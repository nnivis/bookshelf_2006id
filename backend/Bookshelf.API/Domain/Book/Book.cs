namespace Bookshelf.API.Domain;

public class Book
{
    public Guid Id { get; set; }
    public string? OpenLibraryKey { get; set; }
    public string Title { get; set; } = null!;
    public string? AuthorName { get; set; }
    public string? CoverUrl { get; set; }
    public string? Description { get; set; }
    public int? Year { get; set; }
    public string Genres { get; set; } = "[]";
    public DateTime? FetchedAt { get; set; }
    public bool IsCustom { get; set; }
    public Guid? AddedByUserId { get; set; }

    public User? AddedByUser { get; set; }
    public ICollection<UserBook> UserBooks { get; set; } = [];
    public ICollection<Review> Reviews { get; set; } = [];
}
