import SwiftUI

struct LibraryView: View {
    let books: [Book]
    var onAddBook: () -> Void

    var body: some View {
        NavigationStack {
            List(books) { book in
                BookRow(book: book)
                    .listRowBackground(Color.shelfPaper)
            }
            .listStyle(.plain)
            .scrollContentBackground(.hidden)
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
