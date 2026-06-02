export interface RobloxGameInfo {
  universeId: string;
  placeId: string;
  name: string;
  description: string;
  creatorId: string;
  creatorName: string;
  creatorType: string;
  playing: number;
  visits: number;
  maxPlayers: number;
  favoritedCount: number;
  likeCount: number;
  dislikeCount: number;
  thumbnailUrl: string | null;
  gameUrl: string;
}

export function parsePlaceId(input: string): string | null {
  const patterns = [
    /roblox\.com\/games\/(\d+)/i,
    /^(\d+)$/,
  ];
  for (const pattern of patterns) {
    const m = input.match(pattern);
    if (m) return m[1]!;
  }
  return null;
}

export async function getUniverseId(placeId: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://apis.roblox.com/universes/v1/places/${placeId}/universe`,
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { universeId?: number };
    return data.universeId ? String(data.universeId) : null;
  } catch {
    return null;
  }
}

export async function fetchGameInfo(universeId: string, placeId: string): Promise<RobloxGameInfo | null> {
  try {
    const [gameRes, thumbRes, votesRes] = await Promise.all([
      fetch(`https://games.roblox.com/v1/games?universeIds=${universeId}`),
      fetch(
        `https://thumbnails.roblox.com/v1/games/icons?universeIds=${universeId}&size=512x512&format=Png&isCircular=false`,
      ),
      fetch(`https://games.roblox.com/v1/games/votes?universeIds=${universeId}`),
    ]);

    if (!gameRes.ok) return null;

    const gameData = (await gameRes.json()) as {
      data?: Array<{
        name: string;
        description: string;
        creator: { id: number; name: string; type: string };
        playing: number;
        visits: number;
        maxPlayers: number;
        favoritedCount: number;
      }>;
    };

    const game = gameData.data?.[0];
    if (!game) return null;

    let thumbnailUrl: string | null = null;
    if (thumbRes.ok) {
      const thumbData = (await thumbRes.json()) as {
        data?: Array<{ imageUrl?: string }>;
      };
      thumbnailUrl = thumbData.data?.[0]?.imageUrl ?? null;
    }

    let likeCount = 0;
    let dislikeCount = 0;
    if (votesRes.ok) {
      const votesData = (await votesRes.json()) as {
        data?: Array<{ upVotes?: number; downVotes?: number }>;
      };
      const votes = votesData.data?.[0];
      likeCount = votes?.upVotes ?? 0;
      dislikeCount = votes?.downVotes ?? 0;
    }

    return {
      universeId,
      placeId,
      name: game.name,
      description: game.description?.slice(0, 200) || "",
      creatorId:   String(game.creator.id),
      creatorName: game.creator.name,
      creatorType: game.creator.type,
      playing: game.playing ?? 0,
      visits: game.visits ?? 0,
      maxPlayers: game.maxPlayers ?? 0,
      favoritedCount: game.favoritedCount ?? 0,
      likeCount,
      dislikeCount,
      thumbnailUrl,
      gameUrl: `https://www.roblox.com/games/${placeId}`,
    };
  } catch {
    return null;
  }
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}
