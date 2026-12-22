import { readAudioTagsForPlanning } from "../audioTags.ts";
import type { DownloadSource } from "../download/downloadSource.ts";
import { AURRAL_FLOWS_DIR, buildTrackDestination } from "../downloadPaths.ts";
import { sanitizePathPart, type DownloadTrackFields } from "../downloadUtils.ts";
import { isSameCoreAlbum } from "./deemixSearch.ts";

type Delivery = { track: DownloadTrackFields; destination: string };

// A single-track search can find the song on another album than the requested
// one. Aurral then files the track under the album it came from, as it does
// for a Library file that a playlist reuses.
export async function resolveDelivery(
  source: DownloadSource | null,
  filePath: string,
  requested: Delivery,
): Promise<Delivery> {
  if (!source?.tagsTrackAlbum) return requested;
  const file = await readAudioTagsForPlanning(filePath, { probeWritable: false }).catch(() => null);
  if (!file?.album || isSameCoreAlbum(file.album, requested.track.albumName)) return requested;
  const track: DownloadTrackFields = {
    ...requested.track,
    albumName: file.album,
    albumArtist: file.albumArtist,
    albumMbid: null,
    releaseMbid: null,
    releaseYear: file.year,
    trackNumber: file.trackNumber,
    discNumber: file.discNumber,
    albumTrackCount: null,
    albumTrackTitles: null,
  };
  if (requested.destination.startsWith(AURRAL_FLOWS_DIR)) return { ...requested, track };
  return {
    track,
    destination: buildTrackDestination(
      null,
      sanitizePathPart(track.artistName, "Unknown Artist"),
      sanitizePathPart(track.albumName, "Unknown Album"),
    ),
  };
}
