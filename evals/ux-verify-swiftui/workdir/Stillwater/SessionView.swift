import SwiftUI

struct SessionView: View {
    let minutes: Int
    var onClose: () -> Void

    @State private var isRunning = false
    @State private var breathe = false

    var body: some View {
        VStack(spacing: 24) {
            HStack {
                Spacer()
                Button(action: onClose) {
                    Image(systemName: "xmark")
                        .foregroundStyle(Color.stillInk)
                }
                .frame(width: 24, height: 24)
                .accessibilityLabel("End session")
            }

            Text("Breathe in as the circle grows, and out as it shrinks.")
                .font(.system(size: 13))
                .foregroundStyle(Color.stillMuted)
                .multilineTextAlignment(.center)

            Circle()
                .fill(Color.stillAccent.opacity(0.25))
                .frame(width: 220, height: 220)
                .scaleEffect(breathe ? 1.0 : 0.6)
                .animation(.easeInOut(duration: 4).repeatForever(autoreverses: true), value: breathe)
                .onAppear { breathe = true }
                .accessibilityHidden(true)

            Text("\(minutes) min")
                .font(.largeTitle.monospacedDigit())
                .foregroundStyle(Color.stillInk)

            Button {
                isRunning.toggle()
            } label: {
                Image(isRunning ? "PauseGlyph" : "PlayGlyph")
                    .resizable()
                    .frame(width: 28, height: 28)
                    .padding(18)
                    .background(Circle().fill(Color.stillAccent))
            }
        }
        .padding(24)
        .background(Color.white)
    }
}
