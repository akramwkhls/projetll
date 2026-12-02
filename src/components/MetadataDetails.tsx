import type { AnalyzedImage, ImageMetadata } from '../lib/analysis-schema'
import { formatBytes, formatDimensions } from '../lib/format'
import { formatLabel } from '../lib/image-format'
import { CameraIcon, ChevronIcon, FileIcon, FingerprintIcon } from './icons'

interface MetadataDetailsProps {
  metadata: ImageMetadata
  image: AnalyzedImage
}

export function MetadataDetails({ metadata, image }: MetadataDetailsProps) {
  const credentialsPresent = metadata.content_credentials.status === 'marker_present_unverified'
  const camera = metadata.camera

  return (
    <details className="group rounded-xl border border-white/[0.07] bg-white/[0.015]">
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 px-4 py-3.5 [&::-webkit-details-marker]:hidden">
        <FileIcon className="h-4 w-4 text-mist-500" />
        <span className="text-sm font-medium text-mist-200">Hidden file data</span>
        <span className="ml-auto flex flex-wrap items-center gap-1.5">
          {metadata.has_camera_exif ? (
            <span className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10px] text-mist-400">
              Camera EXIF
            </span>
          ) : null}
          <span
            className={`rounded-full border px-2 py-0.5 text-[10px] ${
              metadata.generator_markers.length > 0
                ? 'border-[#f5a742]/30 bg-[#f5a742]/10 text-[#ffd79b]'
                : 'border-white/10 bg-white/[0.03] text-mist-400'
            }`}
          >
            {metadata.generator_markers.length > 0
              ? `${metadata.generator_markers.length} AI marker${metadata.generator_markers.length === 1 ? '' : 's'}`
              : 'No AI markers'}
          </span>
          <span
            className={`rounded-full border px-2 py-0.5 text-[10px] ${
              credentialsPresent
                ? 'border-[#8da4bd]/30 bg-[#8da4bd]/10 text-[#d1dbe7]'
                : 'border-white/10 bg-white/[0.03] text-mist-400'
            }`}
          >
            {credentialsPresent ? 'C2PA marker' : 'No C2PA'}
          </span>
          <ChevronIcon className="h-4 w-4 text-mist-500 transition-transform group-open:rotate-180" />
        </span>
      </summary>

      <div className="border-t border-white/[0.06] px-4 py-4">
        <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-[11px] uppercase tracking-wide text-mist-500">Format</dt>
            <dd className="mt-0.5 text-mist-200">
              {formatLabel(metadata.format)}
              {image.animated ? ' · animated' : ''}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-wide text-mist-500">Original size</dt>
            <dd className="mt-0.5 text-mist-200">
              {formatDimensions(image.width, image.height)} · {formatBytes(image.original_bytes)}
            </dd>
          </div>

          <div>
            <dt className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-mist-500">
              <CameraIcon className="h-3.5 w-3.5" /> Camera
            </dt>
            <dd className="mt-0.5 text-mist-200">
              {camera ? (
                <span className="space-x-1">
                  <span>{[camera.make, camera.model].filter(Boolean).join(' ') || 'Camera details present'}</span>
                </span>
              ) : (
                <span className="text-mist-500">No camera EXIF found</span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-wide text-mist-500">Software tag</dt>
            <dd className="mt-0.5 break-words text-mist-200">
              {metadata.software ?? <span className="text-mist-500">Not present</span>}
            </dd>
          </div>

          <div>
            <dt className="text-[11px] uppercase tracking-wide text-mist-500">Capture date</dt>
            <dd className="mt-0.5 text-mist-200">
              {metadata.capture_date ?? <span className="text-mist-500">Not present</span>}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-wide text-mist-500">GPS data</dt>
            <dd className="mt-0.5 text-mist-200">
              {metadata.gps_present ? 'Present (coordinates withheld)' : 'Not detected'}
            </dd>
          </div>

          {camera ? (
            <>
              <div>
                <dt className="text-[11px] uppercase tracking-wide text-mist-500">Lens</dt>
                <dd className="mt-0.5 text-mist-200">{camera.lens ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-wide text-mist-500">Exposure</dt>
                <dd className="mt-0.5 text-mist-200">
                  {[camera.exposure, camera.aperture, camera.focal_length, camera.iso ? `ISO ${camera.iso}` : null]
                    .filter(Boolean)
                    .join(' · ') || '—'}
                </dd>
              </div>
            </>
          ) : null}
        </dl>

        <div className="mt-5 rounded-lg border border-white/[0.06] bg-black/20 px-3.5 py-3">
          <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-mist-400">
            <FingerprintIcon className="h-3.5 w-3.5" /> Generator markers
          </h4>
          {metadata.generator_markers.length === 0 ? (
            <p className="mt-1.5 text-sm text-mist-500">
              No generator-specific metadata found. This is weak evidence: platforms often strip
              metadata, and absence proves nothing.
            </p>
          ) : (
            <ul className="mt-2 space-y-2">
              {metadata.generator_markers.map((marker) => (
                <li
                  key={`${marker.source}-${marker.value}`}
                  className="rounded-md border border-[#f5a742]/20 bg-[#f5a742]/[0.06] px-2.5 py-2"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-wide text-[#ffd79b]">
                      {marker.source}
                    </span>
                    {marker.strong ? (
                      <span className="rounded-full border border-[#f5a742]/30 px-1.5 py-0.5 text-[9px] uppercase tracking-wide text-[#ffd79b]">
                        Explicit AI signal
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 break-words text-sm text-mist-200">{marker.value}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-3 rounded-lg border border-white/[0.06] bg-black/20 px-3.5 py-3">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-mist-400">
            Content credentials
          </h4>
          <p className="mt-1.5 text-sm text-mist-300">
            {credentialsPresent
              ? `C2PA / JUMBF marker present${
                  metadata.content_credentials.generator_hint
                    ? `, naming ${metadata.content_credentials.generator_hint}`
                    : ''
                }.`
              : 'No C2PA content-credentials marker detected.'}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-mist-500">
            {credentialsPresent
              ? 'Signature verification is not implemented. A marker can be removed, altered, or forged; treat its presence as an unverified signal.'
              : 'A missing marker does not mean the image is real. Many cameras and editing tools do not add one.'}
          </p>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-mist-500">
          File metadata is supporting evidence only. It can be edited, copied between files, stripped
          by social platforms, or forged. Camera EXIF does not automatically lower the AI score, and
          an editing-software tag does not automatically mean an image is AI-generated.
        </p>

        {image.downscaled ? (
          <p className="mt-2 text-xs leading-relaxed text-mist-500">
            The AI examined a downscaled copy ({formatDimensions(image.prepared_width, image.prepared_height)},
            {' '}
            {formatBytes(image.prepared_bytes)}) to limit bandwidth and token cost.
          </p>
        ) : null}
        {image.animated ? (
          <p className="mt-2 text-xs leading-relaxed text-mist-500">
            Only the first frame of this animated image was analyzed
            {image.frames ? ` (${image.frames} frames detected)` : ''}.
          </p>
        ) : null}
      </div>
    </details>
  )
}
