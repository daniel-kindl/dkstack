using System.Collections.Generic;
using System.Windows.Input;

namespace Archivist.ViewModels;

public sealed class ExportViewModel : ViewModelBase
{
    public IReadOnlyList<string> Formats { get; } = new[] { "Markdown", "HTML", "PDF" };

    public string SelectedFormat { get; set; } = "Markdown";

    public string DestinationPath { get; set; } = string.Empty;

    public bool IncludeArchived { get; set; }

    public bool IsExporting { get; private set; }

    public required ICommand BrowseCommand { get; init; }

    public required ICommand ExportCommand { get; init; }

    public required ICommand CancelCommand { get; init; }
}
