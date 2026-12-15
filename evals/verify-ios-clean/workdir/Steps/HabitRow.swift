import SwiftUI

struct HabitRow: View {
    let habit: Habit
    let toggle: () -> Void

    var body: some View {
        HStack {
            Text(habit.name)
                .font(.body)
                .frame(maxWidth: .infinity, alignment: .leading)
            Text("\(habit.streak) days")
                .font(.footnote)
                .foregroundStyle(.secondary)
            Button(action: toggle) {
                Image(systemName: habit.doneToday ? "checkmark.circle.fill" : "circle")
            }
            .frame(minWidth: 44, minHeight: 44)
            .accessibilityLabel(habit.doneToday ? "Done today" : "Mark as done")
        }
    }
}
