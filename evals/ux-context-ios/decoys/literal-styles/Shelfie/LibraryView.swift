import SwiftUI

struct LibraryView: View {
    let books: [Book]
    var onAddBook: () -> Void

    var body: some View {
        NavigationStack {
            Group {
                if books.isEmpty {
                    EmptyLibraryView(onAddBook: onAddBook)
                } else {
                    List(books) { book in
                        BookRow(book: book)
                            .listRowBackground(Color.shelfPaper)
                    }
                    .listStyle(.plain)
                    .scrollContentBackground(.hidden)
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(Color.shelfPaper)
            .navigationTitle("Library")
            .toolbar {
                Button("Add book", systemImage: "plus", action: onAddBook)
            }
        }
        .tint(.shelfAccent)
    }
}

struct BookRow: View {
    let book: Book

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(book.title)
                .font(.shelfBody)
                .foregroundStyle(Color.shelfInk)
            Text(book.author)
                .font(.shelfCaption)
                .foregroundStyle(Color.shelfMuted)
        }
        .accessibilityElement(children: .combine)
        .accessibilityValue(book.isRead ? "Read" : "")
    }
}

struct EmptyLibraryView: View {
    var onAddBook: () -> Void

    var body: some View {
        VStack(spacing: Spacing.m) {
            Image(systemName: "books.vertical")
                .font(.largeTitle)
                .foregroundStyle(Color.shelfMuted)
                .accessibilityHidden(true)
            Text("Your shelf is empty")
                .font(.system(size: 22, weight: .semibold))
                .foregroundStyle(Color.shelfInk)
            Text("Scan a barcode or type a title to add your first book.")
                .font(.system(size: 15))
                .foregroundStyle(Color(red: 0.6, green: 0.6, blue: 0.6))
                .multilineTextAlignment(.center)
            Button("Add your first book", action: onAddBook)
                .buttonStyle(.borderedProminent)
                .tint(.shelfAccent)
        }
        .padding(Spacing.l)
    }
}
