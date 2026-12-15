import SwiftUI

struct ContentView: View {
    @State private var habits = Habit.samples
    @State private var reminder = false

    var body: some View {
        NavigationStack {
            List {
                ForEach($habits) { $habit in
                    HabitRow(habit: habit) { habit.doneToday.toggle() }
                }
                Section {
                    Toggle("Remind me at 20:00", isOn: $reminder)
                }
            }
            .listStyle(.insetGrouped)
            .navigationTitle("Steps")
            .toolbar {
                Button {
                    habits.append(Habit(name: "New habit", streak: 0, doneToday: false))
                } label: {
                    Image(systemName: "plus")
                }
                .accessibilityLabel("Add habit")
            }
        }
    }
}
