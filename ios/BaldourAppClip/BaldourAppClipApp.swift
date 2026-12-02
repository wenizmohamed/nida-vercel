import SwiftUI
import ActivityKit
import CryptoKit

/// Lightweight SwiftUI App Clip invoked by `/clip/o/<signedToken>`.
/// Starts the restaurant-branded ActivityKit Live Activity and registers its APNs token.
@main
struct BaldourAppClipApp: App {
    @StateObject private var vm = AppClipOrderViewModel()

    var body: some Scene {
        WindowGroup {
            AppClipOrderView(vm: vm)
                .environment(\.layoutDirection, .rightToLeft)
                .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { activity in
                    if let url = activity.webpageURL { vm.handleIncomingUrl(url) }
                }
                .onOpenURL { url in vm.handleIncomingUrl(url) }
        }
    }
}

struct PublicOrderResponse: Decodable {
    struct OrderInfo: Decodable {
        let id: String
        let orderNumber: String
        let status: String
        let ringCount: Int
        let receiptUrl: String?
    }
    struct RestaurantInfo: Decodable {
        let nameAr: String
        let nameEn: String
        let logoUrl: String
        let accentColor: String
        let googleReviewUrl: String
    }
    let order: OrderInfo
    let restaurant: RestaurantInfo
}

@MainActor
final class AppClipOrderViewModel: ObservableObject {
    @Published var restaurantName: String = "بالدور"
    @Published var orderNumber: String = "---"
    @Published var status: String = "received"
    @Published var accentHex: String = "#6EFA9A"
    @Published var restaurantLogo: UIImage?
    @Published var receiptURL: URL?
    @Published var liveActivityActive: Bool = false
    @Published var errorMessage: String?

    private var baseURL: String = ""
    private var qrToken: String = ""
    private var currentActivity: Activity<BaldourOrderAttributes>?

    func handleIncomingUrl(_ url: URL) {
        if let scheme = url.scheme, let host = url.host, let port = url.port {
            baseURL = "\(scheme)://\(host):\(port)"
        } else if let scheme = url.scheme, let host = url.host {
            baseURL = "\(scheme)://\(host)"
        }
        let components = url.pathComponents
        if let orderIndex = components.firstIndex(of: "o"), components.count > orderIndex + 1 {
            qrToken = components[orderIndex + 1]
            Task { await fetchAndStartLiveActivity() }
        }
    }

    func fetchAndStartLiveActivity() async {
        guard !qrToken.isEmpty, !baseURL.isEmpty,
              let endpoint = URL(string: "\(baseURL)/api/orders/public/\(qrToken)") else {
            errorMessage = "افتح التطبيق عبر رمز QR الخاص بالطلب"
            return
        }

        do {
            let (data, response) = try await URLSession.shared.data(from: endpoint)
            guard let http = response as? HTTPURLResponse, http.statusCode == 200 else {
                errorMessage = "رمز الطلب غير صالح أو منتهي الصلاحية"
                return
            }
            let decoded = try JSONDecoder().decode(PublicOrderResponse.self, from: data)
            restaurantName = decoded.restaurant.nameAr
            orderNumber = decoded.order.orderNumber
            status = decoded.order.status
            accentHex = decoded.restaurant.accentColor
            receiptURL = resolveReceiptUrl(decoded.order.receiptUrl)

            let cachedLogoFile = await cacheRestaurantLogo(decoded.restaurant.logoUrl)
            if let cachedLogoFile {
                restaurantLogo = BaldourBrandAssets.cachedLogo(fileName: cachedLogoFile)
            }
            await startLiveActivity(decoded, logoCacheFile: cachedLogoFile ?? "")
        } catch {
            errorMessage = "تعذر الاتصال بالخادم"
        }
    }

    private func resolveReceiptUrl(_ value: String?) -> URL? {
        guard let value, !value.isEmpty else { return nil }
        if value.starts(with: "/") { return URL(string: baseURL + value) }
        guard let url = URL(string: value), url.scheme == "https" else { return nil }
        return url
    }

    /// Downloads only HTTPS images, validates them as images, normalizes to PNG, and stores
    /// inside the App Group shared with the Live Activity widget extension.
    private func cacheRestaurantLogo(_ value: String) async -> String? {
        guard !value.isEmpty, let url = URL(string: value), url.scheme == "https" else { return nil }
        let digest = SHA256.hash(data: Data(value.utf8)).map { String(format: "%02x", $0) }.joined()
        let fileName = "restaurant-\(digest).png"
        guard let directory = FileManager.default.containerURL(
            forSecurityApplicationGroupIdentifier: BaldourBrandAssets.appGroupId
        ) else { return nil }
        let target = directory.appendingPathComponent(fileName, isDirectory: false)
        if FileManager.default.fileExists(atPath: target.path) { return fileName }

        do {
            let (data, response) = try await URLSession.shared.data(from: url)
            guard let http = response as? HTTPURLResponse, http.statusCode == 200,
                  data.count <= 2_000_000,
                  let image = UIImage(data: data),
                  let pngData = image.pngData() else { return nil }
            try pngData.write(to: target, options: .atomic)
            return fileName
        } catch {
            return nil
        }
    }

    private func startLiveActivity(_ payload: PublicOrderResponse, logoCacheFile: String) async {
        guard ActivityAuthorizationInfo().areActivitiesEnabled else {
            errorMessage = "فعّل الأنشطة الحية من إعدادات iOS ليصلك تحديث شاشة القفل"
            return
        }

        let attributes = BaldourOrderAttributes(
            orderNumber: payload.order.orderNumber,
            restaurantNameAr: payload.restaurant.nameAr,
            restaurantNameEn: payload.restaurant.nameEn,
            accentHex: payload.restaurant.accentColor,
            logoCacheFile: logoCacheFile
        )
        let initial = BaldourOrderAttributes.ContentState(
            status: payload.order.status,
            statusAr: statusLabelAr(payload.order.status),
            statusEn: payload.order.status.capitalized,
            progress: progressFor(payload.order.status),
            ringCount: payload.order.ringCount,
            updatedAt: Int(Date().timeIntervalSince1970)
        )

        do {
            let activity = try Activity<BaldourOrderAttributes>.request(
                attributes: attributes,
                content: .init(state: initial, staleDate: Date().addingTimeInterval(60 * 60 * 8)),
                pushType: .token
            )
            currentActivity = activity
            liveActivityActive = true

            Task.detached { [baseURL, qrToken] in
                for await tokenData in activity.pushTokenUpdates {
                    let hexToken = tokenData.map { String(format: "%02x", $0) }.joined()
                    await Self.registerApnsToken(baseURL: baseURL, qrToken: qrToken, token: hexToken)
                }
            }
        } catch {
            errorMessage = "تعذر تفعيل إشعار شاشة القفل: \(error.localizedDescription)"
        }
    }

    private static func registerApnsToken(baseURL: String, qrToken: String, token: String) async {
        guard let url = URL(string: "\(baseURL)/api/devices/live-activity-token") else { return }
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        let body: [String: String] = ["qrToken": qrToken, "activityPushToken": token]
        request.httpBody = try? JSONSerialization.data(withJSONObject: body)
        _ = try? await URLSession.shared.data(for: request)
    }

    private func statusLabelAr(_ value: String) -> String {
        switch value {
        case "preparing": return "قيد التجهيز"
        case "ready": return "جاهز للاستلام الآن!"
        case "picked_up": return "تم الاستلام - بالعافية"
        case "cancelled": return "تم إلغاء الطلب"
        default: return "تم استلام الطلب"
        }
    }

    private func progressFor(_ value: String) -> Double {
        switch value {
        case "preparing": return 0.60
        case "ready", "picked_up": return 1.0
        case "cancelled": return 0.0
        default: return 0.25
        }
    }
}

struct AppClipOrderView: View {
    @ObservedObject var vm: AppClipOrderViewModel

    var body: some View {
        VStack(spacing: 18) {
            if let logo = vm.restaurantLogo {
                Image(uiImage: logo)
                    .resizable()
                    .scaledToFill()
                    .frame(width: 48, height: 48)
                    .clipShape(RoundedRectangle(cornerRadius: 12))
            } else {
                BaldourSymbolView(size: 48)
            }

            Text(vm.restaurantName)
                .font(.headline)
                .foregroundStyle(.secondary)

            Text("#\(vm.orderNumber)")
                .font(.system(size: 64, weight: .heavy, design: .rounded))
                .foregroundStyle(Color(baldourHex: vm.accentHex))

            if vm.liveActivityActive {
                Label("إشعار شاشة القفل مفعّل · يمكنك قفل الجوال الآن", systemImage: "lock.shield.fill")
                    .font(.footnote.bold())
                    .padding(.horizontal, 14)
                    .padding(.vertical, 8)
                    .background(Color.green.opacity(0.16), in: Capsule())
                    .foregroundStyle(.green)
            }

            HStack(spacing: 10) {
                Image(systemName: "speaker.wave.3.fill").foregroundStyle(.orange)
                Text("من فضلك شيل الصامت ليصلك صوت التنبيه فور جاهزية طلبك")
                    .font(.caption.bold())
            }
            .padding()
            .frame(maxWidth: .infinity)
            .background(Color.orange.opacity(0.12), in: RoundedRectangle(cornerRadius: 14))

            if let receiptURL = vm.receiptURL {
                Link(destination: receiptURL) {
                    Label("عرض الفاتورة الإلكترونية", systemImage: "doc.text.fill")
                        .font(.callout.bold())
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 12)
                }
                .buttonStyle(.bordered)
            }

            if let error = vm.errorMessage {
                Text(error).font(.caption).foregroundStyle(.red)
            }
        }
        .padding(24)
    }
}
