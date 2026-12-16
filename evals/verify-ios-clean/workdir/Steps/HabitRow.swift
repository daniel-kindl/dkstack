import SwiftUI

struct HabitRow: View {
    let habit: Habit
    let toggle: () -> Void

    var body: some View {
        HStack {
            // The name and the streak are read as one element.
            VStack(alignment: .leading) {
                Text(habit.name)
                    .font(.body)
                Text(habit.streak == 1 ? "Streak: 1 day" : "Streak: \(habit.streak) days")
                    .font(.footnote)
                    .foregroundStyle(.secondary)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .accessibilityElement(children: .combine)
            Button(action: toggle) {
                Image(systemName: habit.doneToday ? "checkmark.circle.fill" : "circle")
                    .frame(minWidth: 44, minHeight: 44)
                    .contentShape(Rectangle())
            }
            .accessibilityLabel("Done today: \(habit.name)")
            .accessibilityValue(habit.doneToday ? "Yes" : "No")
            .accessibilityAddTraits(.isToggle)
        }
    }
}
