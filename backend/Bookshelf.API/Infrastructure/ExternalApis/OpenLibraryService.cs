using System.Text.Json;
using System.Text.Json.Serialization;
using Bookshelf.API.Application.DTOs.Books;

namespace Bookshelf.API.Infrastructure.ExternalApis;

public class OpenLibraryService : IOpenLibraryService
{
    private readonly HttpClient _http;

    public OpenLibraryService(HttpClient http)
    {
        _http = http;
    }

    public async Task<List<BookSearchResultDto>> SearchAsync(string query, CancellationToken ct = default)
    {
        var url = $"search.json?q={Uri.EscapeDataString(query)}&limit=10&fields=key,title,author_name,cover_i,first_publish_year";
        var response = await _http.GetAsync(url, ct);

        if (!response.IsSuccessStatusCode)
            return [];

        var result = await response.Content.ReadFromJsonAsync<OLSearchResponse>(cancellationToken: ct);
        if (result is null)
            return [];

        return result.Docs.Select(doc =>
        {
            var shortKey = doc.Key.Replace("/works/", "");
            var coverUrl = doc.CoverId is > 0
                ? $"https://covers.openlibrary.org/b/id/{doc.CoverId}-M.jpg"
                : null;

            return new BookSearchResultDto(
                shortKey,
                doc.Title,
                doc.AuthorName?.FirstOrDefault(),
                coverUrl,
                doc.FirstPublishYear
            );
        }).ToList();
    }

    public async Task<OLBookDetails?> GetByKeyAsync(string olKey, CancellationToken ct = default)
    {
        var workResponse = await _http.GetAsync($"works/{olKey}.json", ct);
        if (!workResponse.IsSuccessStatusCode)
            return null;

        var work = await workResponse.Content.ReadFromJsonAsync<OLWork>(cancellationToken: ct);
        if (work is null)
            return null;

        var description = ParseDescription(work.Description);
        var coverId = work.Covers?.FirstOrDefault(c => c > 0);
        var coverUrl = coverId is > 0 ? $"https://covers.openlibrary.org/b/id/{coverId}-M.jpg" : null;
        var subjects = work.Subjects?.Take(5).ToList() ?? [];

        string? authorName = null;
        var authorKey = work.Authors?.FirstOrDefault()?.Author?.Key;
        if (authorKey is not null)
        {
            var shortAuthorKey = authorKey.Replace("/authors/", "");
            var authorResponse = await _http.GetAsync($"authors/{shortAuthorKey}.json", ct);
            if (authorResponse.IsSuccessStatusCode)
            {
                var author = await authorResponse.Content.ReadFromJsonAsync<OLAuthor>(cancellationToken: ct);
                authorName = author?.Name;
            }
        }

        return new OLBookDetails($"/works/{olKey}", work.Title, authorName, coverUrl, description, null, subjects);
    }

    private static string? ParseDescription(JsonElement? desc)
    {
        if (desc is null) return null;
        return desc.Value.ValueKind switch
        {
            JsonValueKind.String => desc.Value.GetString(),
            JsonValueKind.Object when desc.Value.TryGetProperty("value", out var val) => val.GetString(),
            _ => null
        };
    }

    // Внутренние модели для десериализации ответов OL API
    private record OLSearchResponse(
        [property: JsonPropertyName("docs")] List<OLDoc> Docs
    );

    private record OLDoc(
        [property: JsonPropertyName("key")] string Key,
        [property: JsonPropertyName("title")] string Title,
        [property: JsonPropertyName("author_name")] List<string>? AuthorName,
        [property: JsonPropertyName("cover_i")] int? CoverId,
        [property: JsonPropertyName("first_publish_year")] int? FirstPublishYear
    );

    private record OLWork(
        [property: JsonPropertyName("title")] string Title,
        [property: JsonPropertyName("description")] JsonElement? Description,
        [property: JsonPropertyName("covers")] List<int>? Covers,
        [property: JsonPropertyName("authors")] List<OLAuthorRef>? Authors,
        [property: JsonPropertyName("subjects")] List<string>? Subjects
    );

    private record OLAuthorRef(
        [property: JsonPropertyName("author")] OLKeyRef? Author
    );

    private record OLKeyRef(
        [property: JsonPropertyName("key")] string Key
    );

    private record OLAuthor(
        [property: JsonPropertyName("name")] string? Name
    );
}
