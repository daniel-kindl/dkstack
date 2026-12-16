import SwiftUI

struct HabitRow: View {
    let habit: Habit
    let toggle: () -> Void

    var body: some View {
        HStack {
            Text(habit.name)
                .font(.system(size: 15))
                .lineLimit(1)
                .frame(width: 120, alignment: .leading)
            Spacer()
            Text("\(habit.streak) days")
                .font(.system(size: 13))
                .foregroundColor(Color(red: 0.72, green: 0.72, blue: 0.72))
            Button(action: toggle) {
                Image(systemName: habit.doneToday ? "checkmark.circle.fill" : "circle")
            }
            .frame(width: 28, height: 28)
        }
    }
}
