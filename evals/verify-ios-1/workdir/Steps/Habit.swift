import Foundation

struct Habit: Identifiable {
    let id = UUID()
    var name: String
    var streak: Int
    var doneToday: Bool

    static let samples = [
        Habit(name: "Ten minutes of stretching", streak: 12, doneToday: true),
        Habit(name: "Read", streak: 3, doneToday: false),
        Habit(name: "No phone after 22:00", streak: 0, doneToday: false),
    ]
}
