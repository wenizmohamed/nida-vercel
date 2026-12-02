import ActivityKit
import SwiftUI
import WidgetKit

@main
struct BaldourLiveActivityWidgetBundle: WidgetBundle {
    var body: some Widget {
        BaldourOrderLiveActivity()
    }
}

/// Restaurant-branded Lock Screen + Dynamic Island rendered natively by iOS 16.2+.
struct BaldourOrderLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: BaldourOrderAttributes.self) { context in
            let isReady = context.state.status == "ready"
            let brandColor = Color(baldourHex: context.attributes.accentHex)
            let brandText = Color.baldourReadableText(onHex: context.attributes.accentHex)
            let logo = BaldourBrandAssets.cachedLogo(fileName: context.attributes.logoCacheFile)

            VStack(alignment: .trailing, spacing: 10) {
                HStack(spacing: 10) {
                    Text("#\(context.attributes.orderNumber)")
                        .font(.title2.weight(.heavy).monospacedDigit())
                        .foregroundStyle(brandText)
                        .padding(.horizontal, 12)
                        .padding(.vertical, 5)
                        .background(brandColor, in: Capsule())

                    Spacer()

                    VStack(alignment: .trailing, spacing: 2) {
                        Text(context.attributes.restaurantNameAr)
                            .font(.headline.bold())
                            .foregroundStyle(.white)
                        Text(context.state.statusAr)
                            .font(.subheadline.bold())
                            .foregroundStyle(isReady ? Color.green : brandColor)
                    }

                    if let logo {
                        Image(uiImage: logo)
                            .resizable()
                            .scaledToFill()
                            .frame(width: 36, height: 36)
                            .clipShape(RoundedRectangle(cornerRadius: 10))
                    } else {
                        BaldourSymbolView(size: 34)
                    }
                }

                ProgressView(value: context.state.progress)
                    .tint(isReady ? .green : brandColor)
            }
            .padding(16)
            .activityBackgroundTint(Color(red: 0.055, green: 0.070, blue: 0.090))
            .activitySystemActionForegroundColor(.white)
            .environment(\.layoutDirection, .rightToLeft)
        } dynamicIsland: { context in
            let isReady = context.state.status == "ready"
            let brandColor = Color(baldourHex: context.attributes.accentHex)
            let logo = BaldourBrandAssets.cachedLogo(fileName: context.attributes.logoCacheFile)

            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Text("#\(context.attributes.orderNumber)")
                        .font(.title3.bold().monospacedDigit())
                        .foregroundStyle(isReady ? .green : brandColor)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    if let logo {
                        Image(uiImage: logo)
                            .resizable()
                            .scaledToFill()
                            .frame(width: 30, height: 30)
                            .clipShape(RoundedRectangle(cornerRadius: 8))
                    } else {
                        BaldourSymbolView(size: 30)
                    }
                }
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(spacing: 6) {
                        Text("\(context.attributes.restaurantNameAr) · \(context.state.statusAr)")
                            .font(.subheadline.bold())
                        ProgressView(value: context.state.progress)
                            .tint(isReady ? .green : brandColor)
                    }
                    .padding(.horizontal, 8)
                }
            } compactLeading: {
                if let logo {
                    Image(uiImage: logo)
                        .resizable()
                        .scaledToFill()
                        .frame(width: 22, height: 22)
                        .clipShape(Circle())
                } else {
                    BaldourSymbolView(size: 22)
                }
            } compactTrailing: {
                Text("#\(context.attributes.orderNumber)")
                    .font(.caption.bold().monospacedDigit())
            } minimal: {
                if let logo {
                    Image(uiImage: logo)
                        .resizable()
                        .scaledToFill()
                        .frame(width: 20, height: 20)
                        .clipShape(Circle())
                } else {
                    BaldourSymbolView(size: 20)
                }
            }
        }
    }
}
