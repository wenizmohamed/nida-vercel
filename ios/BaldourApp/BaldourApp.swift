import SwiftUI

/// Lightweight host container app required by Apple App Store for publishing `BaldourAppClip`.
@main
struct BaldourHostApp: App {
    var body: some Scene {
        WindowGroup {
            NavigationStack {
                VStack(spacing: 18) {
                    BaldourSymbolView(size: 84)
                    Text("بالدور · BALDOUR")
                        .font(.title.bold())
                    Text("امسح رمز QR الخاص بطلبك في المطعم أو المقهى لمتابعة حالة طلبك مباشرةً على شاشة القفل.")
                        .multilineTextAlignment(.center)
                        .foregroundStyle(.secondary)
                        .padding(.horizontal, 28)
                }
                .padding()
                .environment(\.layoutDirection, .rightToLeft)
            }
        }
    }
}
