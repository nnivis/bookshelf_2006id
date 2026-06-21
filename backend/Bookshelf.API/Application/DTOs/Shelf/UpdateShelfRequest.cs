using Bookshelf.API.Domain;

namespace Bookshelf.API.Application.DTOs.Shelf;

public record UpdateShelfRequest(UserBookStatus Status, int? Rating);
