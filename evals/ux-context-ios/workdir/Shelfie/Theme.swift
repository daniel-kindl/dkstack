import SwiftUI

// The tokens of DESIGN.md. Views use these, not literal colors or text sizes.
extension Color {
    static let shelfPaper = Color(red: 0.980, green: 0.969, blue: 0.937)
    static let shelfInk = Color(red: 0.110, green: 0.106, blue: 0.102)
    static let shelfMuted = Color(red: 0.361, green: 0.341, blue: 0.314)
    static let shelfAccent = Color(red: 0.478, green: 0.122, blue: 0.169)
}

extension Font {
    static let shelfTitle = Font.system(.title2, design: .serif).weight(.semibold)
    static let shelfBody = Font.system(.body, design: .serif)
    static let shelfCaption = Font.footnote
}

enum Spacing {
    static let s: CGFloat = 8
    static let m: CGFloat = 16
    static let l: CGFloat = 24
}
