using Bookshelf.API.Domain;

namespace Bookshelf.API.Application.DTOs.Shelf;

public record AddToShelfRequest(Guid BookId, UserBookStatus Status);
