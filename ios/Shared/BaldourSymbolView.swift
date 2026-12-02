import SwiftUI

/// Native three-stage queue symbol recreated from the supplied بالدور visual identity.
public struct BaldourSymbolView: View {
    public var size: CGFloat

    public init(size: CGFloat = 44) {
        self.size = size
    }

    public var body: some View {
        HStack(spacing: size * 0.10) {
            VStack(spacing: size * 0.07) {
                Circle()
                    .stroke(Color(baldourHex: "#6EFA9A"), lineWidth: size * 0.025)
                    .background(Circle().fill(Color(baldourHex: "#6EFA9A").opacity(0.22)))
                    .frame(width: size * 0.28, height: size * 0.28)
                    .shadow(color: Color(baldourHex: "#6EFA9A").opacity(0.65), radius: size * 0.10)
                Circle()
                    .fill(Color(baldourHex: "#11B7AD"))
                    .frame(width: size * 0.23, height: size * 0.23)
                Circle()
                    .fill(Color(baldourHex: "#0A5557"))
                    .frame(width: size * 0.20, height: size * 0.20)
            }
            RoundedRectangle(cornerRadius: size * 0.015)
                .fill(Color(baldourHex: "#D9F8F3"))
                .frame(width: size * 0.035, height: size * 0.88)
        }
        .frame(width: size * 0.55, height: size)
        .environment(\.layoutDirection, .leftToRight)
        .accessibilityHidden(true)
    }
}
