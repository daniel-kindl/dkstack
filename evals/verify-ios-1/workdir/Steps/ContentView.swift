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
                    HStack {
                        Text("Remind me at 20:00")
                        Spacer()
                        Image(systemName: reminder ? "bell.fill" : "bell.slash")
                    }
                    .onTapGesture { reminder.toggle() }
                }
            }
            .listStyle(.insetGrouped)
            .navigationTitle("Steps")
            .toolbar {
                Button {
                    habits.append(Habit(name: "New habit", streak: 0, doneToday: false))
                } label: {
                    Image("add-habit")
                }
            }
        }
    }
}
