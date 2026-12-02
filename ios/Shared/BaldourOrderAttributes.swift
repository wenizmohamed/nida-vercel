import Foundation
import ActivityKit
import SwiftUI
import UIKit

/// Shared ActivityKit model matching `src/lib/apns.ts` `content-state` JSON payload 1:1.
public struct BaldourOrderAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        public var status: String      // received | preparing | ready | picked_up | cancelled
        public var statusAr: String
        public var statusEn: String
        public var progress: Double    // 0.25 -> 0.60 -> 1.00
        public var ringCount: Int
        public var updatedAt: Int

        public init(
            status: String,
            statusAr: String,
            statusEn: String,
            progress: Double,
            ringCount: Int,
            updatedAt: Int
        ) {
            self.status = status
            self.statusAr = statusAr
            self.statusEn = statusEn
            self.progress = progress
            self.ringCount = ringCount
            self.updatedAt = updatedAt
        }
    }

    public var orderNumber: String
    public var restaurantNameAr: String
    public var restaurantNameEn: String
    public var accentHex: String
    /// PNG filename inside the shared App Group, downloaded and validated by the App Clip.
    public var logoCacheFile: String

    public init(
        orderNumber: String,
        restaurantNameAr: String,
        restaurantNameEn: String,
        accentHex: String = "#0F766E",
        logoCacheFile: String = ""
    ) {
        self.orderNumber = orderNumber
        self.restaurantNameAr = restaurantNameAr
        self.restaurantNameEn = restaurantNameEn
        self.accentHex = accentHex
        self.logoCacheFile = logoCacheFile
    }
}

public enum BaldourBrandAssets {
    public static let appGroupId = "group.com.baldour.shared"

    public static func cachedLogo(fileName: String) -> UIImage? {
        guard !fileName.isEmpty,
              fileName.hasPrefix("restaurant-"),
              fileName.hasSuffix(".png"),
              !fileName.contains(".."),
              let directory = FileManager.default.containerURL(
                forSecurityApplicationGroupIdentifier: appGroupId
              ) else { return nil }
        let url = directory.appendingPathComponent(fileName, isDirectory: false)
        return UIImage(contentsOfFile: url.path)
    }
}

public extension Color {
    init(baldourHex: String) {
        let clean = baldourHex.replacingOccurrences(of: "#", with: "")
        guard clean.count == 6, let value = UInt64(clean, radix: 16) else {
            self = Color(red: 110.0 / 255.0, green: 250.0 / 255.0, blue: 154.0 / 255.0)
            return
        }
        self = Color(
            red: Double((value >> 16) & 0xFF) / 255.0,
            green: Double((value >> 8) & 0xFF) / 255.0,
            blue: Double(value & 0xFF) / 255.0
        )
    }

    static func baldourReadableText(onHex hex: String) -> Color {
        let clean = hex.replacingOccurrences(of: "#", with: "")
        guard clean.count == 6, let value = UInt64(clean, radix: 16) else { return .white }
        func linear(_ channel: Double) -> Double {
            let c = channel / 255.0
            return c <= 0.03928 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4)
        }
        let r = linear(Double((value >> 16) & 0xFF))
        let g = linear(Double((value >> 8) & 0xFF))
        let b = linear(Double(value & 0xFF))
        let luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
        return luminance > 0.42 ? Color(red: 0.06, green: 0.08, blue: 0.10) : .white
    }
}
