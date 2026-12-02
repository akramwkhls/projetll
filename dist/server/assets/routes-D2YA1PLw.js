import { useCallback, useEffect, useRef, useState } from "react";
import { a as publicConfigSchema, c as MAX_IMAGE_SIDE, d as sniffImageFormat, i as analysisResponseSchema, l as MAX_ORIGINAL_BYTES, n as inspectAnimation, o as VERDICT_BANDS, r as analysisErrorSchema, s as ACCEPTED_IMAGE_TYPES, u as formatLabel } from "./router-DqzrsxI0.js";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
// src/components/tone.ts
var VERDICT_TONE_STYLES = {
	critical: {
		text: "text-[#ff9a9a]",
		chip: "border-[#ff6b6b]/35 bg-[#ff6b6b]/10 text-[#ffb4b4]",
		stroke: "text-[#ff6b6b]",
		dot: "bg-[#ff6b6b]"
	},
	warning: {
		text: "text-[#ffc774]",
		chip: "border-[#f5a742]/35 bg-[#f5a742]/10 text-[#ffd79b]",
		stroke: "text-[#f5a742]",
		dot: "bg-[#f5a742]"
	},
	neutral: {
		text: "text-[#bcc9da]",
		chip: "border-[#8da4bd]/30 bg-[#8da4bd]/10 text-[#d1dbe7]",
		stroke: "text-[#8da4bd]",
		dot: "bg-[#8da4bd]"
	},
	positive: {
		text: "text-[#83e3c0]",
		chip: "border-[#4fcfa1]/35 bg-[#4fcfa1]/10 text-[#a9f0d6]",
		stroke: "text-[#4fcfa1]",
		dot: "bg-[#4fcfa1]"
	},
	affirmative: {
		text: "text-[#8cf0a8]",
		chip: "border-[#5fe3a1]/35 bg-[#5fe3a1]/10 text-[#b8f7c8]",
		stroke: "text-[#5fe3a1]",
		dot: "bg-[#5fe3a1]"
	}
};
var SEVERITY_STYLES = {
	high: {
		label: "High",
		chip: "border-[#ff6b6b]/30 bg-[#ff6b6b]/10 text-[#ffb4b4]",
		dot: "bg-[#ff6b6b]"
	},
	medium: {
		label: "Medium",
		chip: "border-[#f5a742]/30 bg-[#f5a742]/10 text-[#ffd79b]",
		dot: "bg-[#f5a742]"
	},
	low: {
		label: "Low",
		chip: "border-[#8da4bd]/30 bg-[#8da4bd]/10 text-[#d1dbe7]",
		dot: "bg-[#8da4bd]"
	}
};
var CONFIDENCE_LABEL = {
	low: "Low confidence",
	medium: "Medium confidence",
	high: "High confidence"
};
// src/components/icons.tsx
function Icon({ children, ...props }) {
	return /* @__PURE__ */ jsx("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: 1.6,
		strokeLinecap: "round",
		strokeLinejoin: "round",
		"aria-hidden": "true",
		focusable: "false",
		...props,
		children
	});
}
function ScanIcon(props) {
	return /* @__PURE__ */ jsxs(Icon, {
		...props,
		children: [
			/* @__PURE__ */ jsx("path", { d: "M4 9V6.5A2.5 2.5 0 0 1 6.5 4H9" }),
			/* @__PURE__ */ jsx("path", { d: "M15 4h2.5A2.5 2.5 0 0 1 20 6.5V9" }),
			/* @__PURE__ */ jsx("path", { d: "M20 15v2.5a2.5 2.5 0 0 1-2.5 2.5H15" }),
			/* @__PURE__ */ jsx("path", { d: "M9 20H6.5A2.5 2.5 0 0 1 4 17.5V15" }),
			/* @__PURE__ */ jsx("path", { d: "M4 12h16" })
		]
	});
}
function UploadIcon(props) {
	return /* @__PURE__ */ jsxs(Icon, {
		...props,
		children: [
			/* @__PURE__ */ jsx("path", { d: "M12 16V4" }),
			/* @__PURE__ */ jsx("path", { d: "m7.5 8.5 4.5-4.5 4.5 4.5" }),
			/* @__PURE__ */ jsx("path", { d: "M5 15v3.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V15" })
		]
	});
}
function SparkIcon(props) {
	return /* @__PURE__ */ jsxs(Icon, {
		...props,
		children: [
			/* @__PURE__ */ jsx("path", { d: "M12 3.5 13.6 9l5.4 1.6-5.4 1.7L12 17.8l-1.6-5.5L5 10.6 10.4 9 12 3.5Z" }),
			/* @__PURE__ */ jsx("path", { d: "M19 16.5v3" }),
			/* @__PURE__ */ jsx("path", { d: "M17.5 18h3" })
		]
	});
}
function AlertIcon(props) {
	return /* @__PURE__ */ jsxs(Icon, {
		...props,
		children: [
			/* @__PURE__ */ jsx("path", { d: "M12 4.5 20 19H4L12 4.5Z" }),
			/* @__PURE__ */ jsx("path", { d: "M12 9.5v4.5" }),
			/* @__PURE__ */ jsx("path", { d: "M12 17h.01" })
		]
	});
}
function CheckIcon(props) {
	return /* @__PURE__ */ jsx(Icon, {
		...props,
		children: /* @__PURE__ */ jsx("path", { d: "m5 12.5 4.2 4.2L19 6.8" })
	});
}
function ShieldIcon(props) {
	return /* @__PURE__ */ jsxs(Icon, {
		...props,
		children: [/* @__PURE__ */ jsx("path", { d: "M12 3.5 19 6v5.2c0 4.2-2.8 7.6-7 9.3-4.2-1.7-7-5.1-7-9.3V6l7-2.5Z" }), /* @__PURE__ */ jsx("path", { d: "m9 12 2 2 4-4" })]
	});
}
function CameraIcon(props) {
	return /* @__PURE__ */ jsxs(Icon, {
		...props,
		children: [/* @__PURE__ */ jsx("path", { d: "M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2l1.1-1.8h6.4L16.3 6h1.2A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5v-8Z" }), /* @__PURE__ */ jsx("circle", {
			cx: "12",
			cy: "12.5",
			r: "3.2"
		})]
	});
}
function FileIcon(props) {
	return /* @__PURE__ */ jsxs(Icon, {
		...props,
		children: [
			/* @__PURE__ */ jsx("path", { d: "M6 3.5h7.5L19 9v11.5H6V3.5Z" }),
			/* @__PURE__ */ jsx("path", { d: "M13.5 3.5V9H19" }),
			/* @__PURE__ */ jsx("path", { d: "M9 13h6" }),
			/* @__PURE__ */ jsx("path", { d: "M9 16.5h4" })
		]
	});
}
function InfoIcon(props) {
	return /* @__PURE__ */ jsxs(Icon, {
		...props,
		children: [
			/* @__PURE__ */ jsx("circle", {
				cx: "12",
				cy: "12",
				r: "8.5"
			}),
			/* @__PURE__ */ jsx("path", { d: "M12 11v5" }),
			/* @__PURE__ */ jsx("path", { d: "M12 8h.01" })
		]
	});
}
function RotateIcon(props) {
	return /* @__PURE__ */ jsxs(Icon, {
		...props,
		children: [/* @__PURE__ */ jsx("path", { d: "M20 11a8 8 0 1 0-2.4 5.7" }), /* @__PURE__ */ jsx("path", { d: "M20 5v6h-6" })]
	});
}
function EyeIcon(props) {
	return /* @__PURE__ */ jsxs(Icon, {
		...props,
		children: [/* @__PURE__ */ jsx("path", { d: "M3.5 12S6.5 6.5 12 6.5 20.5 12 20.5 12 17.5 17.5 12 17.5 3.5 12 3.5 12Z" }), /* @__PURE__ */ jsx("circle", {
			cx: "12",
			cy: "12",
			r: "2.8"
		})]
	});
}
function FingerprintIcon(props) {
	return /* @__PURE__ */ jsxs(Icon, {
		...props,
		children: [
			/* @__PURE__ */ jsx("path", { d: "M12 4.5c-2.2 0-4.2 1-5.5 2.6" }),
			/* @__PURE__ */ jsx("path", { d: "M4.7 9.7A7.3 7.3 0 0 1 12 4.5a7.3 7.3 0 0 1 7.3 7.3c0 2.2-.3 4.3-.9 6.2" }),
			/* @__PURE__ */ jsx("path", { d: "M19.3 10.6c.1 2.3-.2 4.5-.9 6.5" }),
			/* @__PURE__ */ jsx("path", { d: "M7.4 19.2c1-1.7 1.4-3.8 1.4-6a3.2 3.2 0 0 1 6.4 0c0 1.6-.2 3.2-.7 4.6" }),
			/* @__PURE__ */ jsx("path", { d: "M9.3 7.6A3.6 3.6 0 0 0 8.7 9c0 2.7-.4 5.2-1.2 7.3" })
		]
	});
}
function ChevronIcon(props) {
	return /* @__PURE__ */ jsx(Icon, {
		...props,
		children: /* @__PURE__ */ jsx("path", { d: "m7 10 5 5 5-5" })
	});
}
function ArrowRightIcon(props) {
	return /* @__PURE__ */ jsxs(Icon, {
		...props,
		children: [/* @__PURE__ */ jsx("path", { d: "M4 12h15" }), /* @__PURE__ */ jsx("path", { d: "m14 7 5 5-5 5" })]
	});
}
function SpinnerIcon({ className = "", ...props }) {
	return /* @__PURE__ */ jsxs("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		className: `animate-spin ${className}`,
		"aria-hidden": "true",
		focusable: "false",
		...props,
		children: [/* @__PURE__ */ jsx("circle", {
			cx: "12",
			cy: "12",
			r: "8.5",
			stroke: "currentColor",
			strokeOpacity: "0.2",
			strokeWidth: "2"
		}), /* @__PURE__ */ jsx("path", {
			d: "M20.5 12a8.5 8.5 0 0 0-8.5-8.5",
			stroke: "currentColor",
			strokeWidth: "2",
			strokeLinecap: "round"
		})]
	});
}
function BrandMark({ className = "" }) {
	return /* @__PURE__ */ jsxs("svg", {
		viewBox: "0 0 40 40",
		className,
		"aria-hidden": "true",
		focusable: "false",
		children: [
			/* @__PURE__ */ jsx("path", {
				d: "M20 3.5 34.5 11v18L20 36.5 5.5 29V11L20 3.5Z",
				fill: "rgba(95,227,161,0.08)",
				stroke: "currentColor",
				strokeWidth: "1.4"
			}),
			/* @__PURE__ */ jsx("path", {
				d: "M13.5 13.5 20 27l6.5-13.5",
				stroke: "currentColor",
				strokeWidth: "1.8",
				strokeLinecap: "round",
				strokeLinejoin: "round"
			}),
			/* @__PURE__ */ jsx("path", {
				d: "M20 27v5",
				stroke: "currentColor",
				strokeWidth: "1.2",
				strokeLinecap: "round",
				opacity: "0.55"
			}),
			/* @__PURE__ */ jsx("circle", {
				cx: "20",
				cy: "9.6",
				r: "1.4",
				fill: "currentColor"
			})
		]
	});
}
// src/components/Gauge.tsx
function Gauge({ score, verdictKey, confidence }) {
	const [displayScore, setDisplayScore] = useState(0);
	const verdict = VERDICT_BANDS.find((band) => band.key === verdictKey) ?? VERDICT_BANDS[2];
	const tone = VERDICT_TONE_STYLES[verdict.tone];
	useEffect(() => {
		if (typeof window === "undefined") return;
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			setDisplayScore(score);
			return;
		}
		let frame = 0;
		const start = performance.now();
		const duration = 1e3;
		const tick = (now) => {
			const progress = Math.min(1, (now - start) / duration);
			const eased = 1 - (1 - progress) ** 3;
			setDisplayScore(score * eased);
			if (progress < 1) frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	}, [score]);
	const dashOffset = 100 - displayScore;
	return /* @__PURE__ */ jsxs("div", {
		className: "flex flex-col items-center",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "mb-1 flex items-center gap-1.5 self-start text-[10px] font-semibold uppercase tracking-[0.18em] text-mist-500",
				children: ["Estimated likelihood", /* @__PURE__ */ jsx(InfoIcon, { className: "h-3.5 w-3.5 text-mist-600" })]
			}),
			/* @__PURE__ */ jsx("div", {
				className: `relative w-full max-w-[280px] ${tone.stroke}`,
				role: "img",
				"aria-label": `Estimated AI-generation likelihood: ${score} percent. Verdict: ${verdict.label}. ${CONFIDENCE_LABEL[confidence]}.`,
				children: /* @__PURE__ */ jsxs("svg", {
					viewBox: "0 0 240 148",
					className: "w-full",
					"aria-hidden": "true",
					children: [
						/* @__PURE__ */ jsx("path", {
							d: "M 24 120 A 96 96 0 0 1 216 120",
							pathLength: 100,
							fill: "none",
							stroke: "rgba(255,255,255,0.075)",
							strokeWidth: 13,
							strokeLinecap: "round"
						}),
						/* @__PURE__ */ jsx("path", {
							d: "M 24 120 A 96 96 0 0 1 216 120",
							pathLength: 100,
							fill: "none",
							stroke: "currentColor",
							strokeWidth: 13,
							strokeLinecap: "round",
							strokeDasharray: "100 100",
							strokeDashoffset: dashOffset,
							className: "gauge-arc"
						}),
						/* @__PURE__ */ jsx("line", {
							x1: "24",
							y1: "120",
							x2: "30",
							y2: "120",
							stroke: "rgba(255,255,255,0.25)",
							strokeWidth: "2",
							strokeLinecap: "round"
						}),
						/* @__PURE__ */ jsx("line", {
							x1: "120",
							y1: "24",
							x2: "120",
							y2: "30",
							stroke: "rgba(255,255,255,0.18)",
							strokeWidth: "2",
							strokeLinecap: "round"
						}),
						/* @__PURE__ */ jsx("line", {
							x1: "210",
							y1: "120",
							x2: "216",
							y2: "120",
							stroke: "rgba(255,255,255,0.25)",
							strokeWidth: "2",
							strokeLinecap: "round"
						}),
						/* @__PURE__ */ jsxs("text", {
							x: "120",
							y: "108",
							textAnchor: "middle",
							className: "fill-mist-100",
							style: {
								fontSize: 44,
								fontWeight: 600,
								fontVariantNumeric: "tabular-nums",
								letterSpacing: "-0.04em"
							},
							children: [Math.round(displayScore), /* @__PURE__ */ jsx("tspan", {
								style: {
									fontSize: 18,
									fontWeight: 500
								},
								children: "%"
							})]
						}),
						/* @__PURE__ */ jsx("text", {
							x: "120",
							y: "126",
							textAnchor: "middle",
							className: "fill-mist-500",
							style: { fontSize: 8.5 },
							children: "estimated, not measured"
						}),
						/* @__PURE__ */ jsx("text", {
							x: "24",
							y: "142",
							textAnchor: "middle",
							className: "fill-mist-600",
							style: { fontSize: 8 },
							children: "0"
						}),
						/* @__PURE__ */ jsx("text", {
							x: "120",
							y: "142",
							textAnchor: "middle",
							className: "fill-mist-600",
							style: { fontSize: 8 },
							children: "50"
						}),
						/* @__PURE__ */ jsx("text", {
							x: "216",
							y: "142",
							textAnchor: "middle",
							className: "fill-mist-600",
							style: { fontSize: 8 },
							children: "100"
						})
					]
				})
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "mt-2 flex flex-wrap items-center justify-center gap-2",
				children: [/* @__PURE__ */ jsxs("span", {
					className: `inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${tone.chip}`,
					children: [/* @__PURE__ */ jsx("span", {
						className: `h-1.5 w-1.5 rounded-full ${tone.dot}`,
						"aria-hidden": "true"
					}), verdict.label]
				}), /* @__PURE__ */ jsx("span", {
					className: "inline-flex items-center rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-mist-400",
					children: CONFIDENCE_LABEL[confidence]
				})]
			}),
			/* @__PURE__ */ jsx("p", {
				className: "mt-2 max-w-[280px] text-center text-xs leading-relaxed text-mist-500",
				children: verdict.description
			})
		]
	});
}
// src/components/EvidenceList.tsx
function AiEvidenceList({ items }) {
	return /* @__PURE__ */ jsxs("section", {
		"aria-labelledby": "ai-evidence-heading",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "mb-3 flex items-center justify-between gap-3",
			children: [/* @__PURE__ */ jsxs("h3", {
				id: "ai-evidence-heading",
				className: "flex items-center gap-2 text-sm font-semibold text-mist-100",
				children: [/* @__PURE__ */ jsx(ScanIcon, { className: "h-4 w-4 text-[#ff9a9a]" }), "Signs suggesting AI"]
			}), /* @__PURE__ */ jsxs("span", {
				className: "font-mono text-[11px] text-mist-500",
				children: [
					items.length,
					" ",
					items.length === 1 ? "signal" : "signals"
				]
			})]
		}), items.length === 0 ? /* @__PURE__ */ jsx("p", {
			className: "rounded-lg border border-dashed border-white/10 bg-white/[0.015] px-3.5 py-3 text-sm leading-relaxed text-mist-500",
			children: "The model did not flag specific AI artifacts. Absence of visible artifacts does not prove authenticity."
		}) : /* @__PURE__ */ jsx("ul", {
			className: "space-y-2",
			children: items.map((item) => {
				const severity = SEVERITY_STYLES[item.severity];
				return /* @__PURE__ */ jsxs("li", {
					className: "rounded-lg border border-white/[0.07] bg-white/[0.02] px-3.5 py-3",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "flex flex-wrap items-start justify-between gap-2",
							children: [/* @__PURE__ */ jsx("h4", {
								className: "text-sm font-medium text-mist-100",
								children: item.title
							}), /* @__PURE__ */ jsxs("span", {
								className: `inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${severity.chip}`,
								children: [/* @__PURE__ */ jsx("span", {
									className: `h-1 w-1 rounded-full ${severity.dot}`,
									"aria-hidden": "true"
								}), severity.label]
							})]
						}),
						/* @__PURE__ */ jsx("p", {
							className: "mt-1.5 text-sm leading-relaxed text-mist-400",
							children: item.detail
						}),
						/* @__PURE__ */ jsxs("p", {
							className: "mt-2 font-mono text-[11px] text-mist-600",
							children: [
								/* @__PURE__ */ jsx("span", {
									className: "text-mist-500",
									children: "Region:"
								}),
								" ",
								item.area
							]
						})
					]
				}, `${item.title}-${item.area}`);
			})
		})]
	});
}
function AuthenticityEvidenceList({ items }) {
	return /* @__PURE__ */ jsxs("section", {
		"aria-labelledby": "authenticity-heading",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "mb-3 flex items-center justify-between gap-3",
			children: [/* @__PURE__ */ jsxs("h3", {
				id: "authenticity-heading",
				className: "flex items-center gap-2 text-sm font-semibold text-mist-100",
				children: [/* @__PURE__ */ jsx(CheckIcon, { className: "h-4 w-4 text-[#8cf0a8]" }), "Signs supporting authenticity"]
			}), /* @__PURE__ */ jsxs("span", {
				className: "font-mono text-[11px] text-mist-500",
				children: [
					items.length,
					" ",
					items.length === 1 ? "signal" : "signals"
				]
			})]
		}), items.length === 0 ? /* @__PURE__ */ jsx("p", {
			className: "rounded-lg border border-dashed border-white/10 bg-white/[0.015] px-3.5 py-3 text-sm leading-relaxed text-mist-500",
			children: "No specific camera-like evidence was identified. Compression, editing, or low resolution can hide useful detail."
		}) : /* @__PURE__ */ jsx("ul", {
			className: "space-y-2",
			children: items.map((item) => /* @__PURE__ */ jsxs("li", {
				className: "rounded-lg border border-white/[0.07] bg-white/[0.02] px-3.5 py-3",
				children: [/* @__PURE__ */ jsx("h4", {
					className: "text-sm font-medium text-mist-100",
					children: item.title
				}), /* @__PURE__ */ jsx("p", {
					className: "mt-1.5 text-sm leading-relaxed text-mist-400",
					children: item.detail
				})]
			}, item.title))
		})]
	});
}
// src/lib/format.ts
function formatBytes(bytes) {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
	return `${(bytes / 1048576).toFixed(2)} MB`;
}
function formatDimensions(width, height) {
	return `${width.toLocaleString("en-US")} × ${height.toLocaleString("en-US")}`;
}
// src/components/MetadataDetails.tsx
function MetadataDetails({ metadata, image }) {
	const credentialsPresent = metadata.content_credentials.status === "marker_present_unverified";
	const camera = metadata.camera;
	return /* @__PURE__ */ jsxs("details", {
		className: "group rounded-xl border border-white/[0.07] bg-white/[0.015]",
		children: [/* @__PURE__ */ jsxs("summary", {
			className: "flex cursor-pointer list-none flex-wrap items-center gap-2 px-4 py-3.5 [&::-webkit-details-marker]:hidden",
			children: [
				/* @__PURE__ */ jsx(FileIcon, { className: "h-4 w-4 text-mist-500" }),
				/* @__PURE__ */ jsx("span", {
					className: "text-sm font-medium text-mist-200",
					children: "Hidden file data"
				}),
				/* @__PURE__ */ jsxs("span", {
					className: "ml-auto flex flex-wrap items-center gap-1.5",
					children: [
						metadata.has_camera_exif ? /* @__PURE__ */ jsx("span", {
							className: "rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10px] text-mist-400",
							children: "Camera EXIF"
						}) : null,
						/* @__PURE__ */ jsx("span", {
							className: `rounded-full border px-2 py-0.5 text-[10px] ${metadata.generator_markers.length > 0 ? "border-[#f5a742]/30 bg-[#f5a742]/10 text-[#ffd79b]" : "border-white/10 bg-white/[0.03] text-mist-400"}`,
							children: metadata.generator_markers.length > 0 ? `${metadata.generator_markers.length} AI marker${metadata.generator_markers.length === 1 ? "" : "s"}` : "No AI markers"
						}),
						/* @__PURE__ */ jsx("span", {
							className: `rounded-full border px-2 py-0.5 text-[10px] ${credentialsPresent ? "border-[#8da4bd]/30 bg-[#8da4bd]/10 text-[#d1dbe7]" : "border-white/10 bg-white/[0.03] text-mist-400"}`,
							children: credentialsPresent ? "C2PA marker" : "No C2PA"
						}),
						/* @__PURE__ */ jsx(ChevronIcon, { className: "h-4 w-4 text-mist-500 transition-transform group-open:rotate-180" })
					]
				})
			]
		}), /* @__PURE__ */ jsxs("div", {
			className: "border-t border-white/[0.06] px-4 py-4",
			children: [
				/* @__PURE__ */ jsxs("dl", {
					className: "grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2",
					children: [
						/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", {
							className: "text-[11px] uppercase tracking-wide text-mist-500",
							children: "Format"
						}), /* @__PURE__ */ jsxs("dd", {
							className: "mt-0.5 text-mist-200",
							children: [formatLabel(metadata.format), image.animated ? " · animated" : ""]
						})] }),
						/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", {
							className: "text-[11px] uppercase tracking-wide text-mist-500",
							children: "Original size"
						}), /* @__PURE__ */ jsxs("dd", {
							className: "mt-0.5 text-mist-200",
							children: [
								formatDimensions(image.width, image.height),
								" · ",
								formatBytes(image.original_bytes)
							]
						})] }),
						/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsxs("dt", {
							className: "flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-mist-500",
							children: [/* @__PURE__ */ jsx(CameraIcon, { className: "h-3.5 w-3.5" }), " Camera"]
						}), /* @__PURE__ */ jsx("dd", {
							className: "mt-0.5 text-mist-200",
							children: camera ? /* @__PURE__ */ jsx("span", {
								className: "space-x-1",
								children: /* @__PURE__ */ jsx("span", { children: [camera.make, camera.model].filter(Boolean).join(" ") || "Camera details present" })
							}) : /* @__PURE__ */ jsx("span", {
								className: "text-mist-500",
								children: "No camera EXIF found"
							})
						})] }),
						/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", {
							className: "text-[11px] uppercase tracking-wide text-mist-500",
							children: "Software tag"
						}), /* @__PURE__ */ jsx("dd", {
							className: "mt-0.5 break-words text-mist-200",
							children: metadata.software ?? /* @__PURE__ */ jsx("span", {
								className: "text-mist-500",
								children: "Not present"
							})
						})] }),
						/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", {
							className: "text-[11px] uppercase tracking-wide text-mist-500",
							children: "Capture date"
						}), /* @__PURE__ */ jsx("dd", {
							className: "mt-0.5 text-mist-200",
							children: metadata.capture_date ?? /* @__PURE__ */ jsx("span", {
								className: "text-mist-500",
								children: "Not present"
							})
						})] }),
						/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", {
							className: "text-[11px] uppercase tracking-wide text-mist-500",
							children: "GPS data"
						}), /* @__PURE__ */ jsx("dd", {
							className: "mt-0.5 text-mist-200",
							children: metadata.gps_present ? "Present (coordinates withheld)" : "Not detected"
						})] }),
						camera ? /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", {
							className: "text-[11px] uppercase tracking-wide text-mist-500",
							children: "Lens"
						}), /* @__PURE__ */ jsx("dd", {
							className: "mt-0.5 text-mist-200",
							children: camera.lens ?? "—"
						})] }), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("dt", {
							className: "text-[11px] uppercase tracking-wide text-mist-500",
							children: "Exposure"
						}), /* @__PURE__ */ jsx("dd", {
							className: "mt-0.5 text-mist-200",
							children: [
								camera.exposure,
								camera.aperture,
								camera.focal_length,
								camera.iso ? `ISO ${camera.iso}` : null
							].filter(Boolean).join(" · ") || "—"
						})] })] }) : null
					]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "mt-5 rounded-lg border border-white/[0.06] bg-black/20 px-3.5 py-3",
					children: [/* @__PURE__ */ jsxs("h4", {
						className: "flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-mist-400",
						children: [/* @__PURE__ */ jsx(FingerprintIcon, { className: "h-3.5 w-3.5" }), " Generator markers"]
					}), metadata.generator_markers.length === 0 ? /* @__PURE__ */ jsx("p", {
						className: "mt-1.5 text-sm text-mist-500",
						children: "No generator-specific metadata found. This is weak evidence: platforms often strip metadata, and absence proves nothing."
					}) : /* @__PURE__ */ jsx("ul", {
						className: "mt-2 space-y-2",
						children: metadata.generator_markers.map((marker) => /* @__PURE__ */ jsxs("li", {
							className: "rounded-md border border-[#f5a742]/20 bg-[#f5a742]/[0.06] px-2.5 py-2",
							children: [/* @__PURE__ */ jsxs("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [/* @__PURE__ */ jsx("span", {
									className: "font-mono text-[10px] uppercase tracking-wide text-[#ffd79b]",
									children: marker.source
								}), marker.strong ? /* @__PURE__ */ jsx("span", {
									className: "rounded-full border border-[#f5a742]/30 px-1.5 py-0.5 text-[9px] uppercase tracking-wide text-[#ffd79b]",
									children: "Explicit AI signal"
								}) : null]
							}), /* @__PURE__ */ jsx("p", {
								className: "mt-1 break-words text-sm text-mist-200",
								children: marker.value
							})]
						}, `${marker.source}-${marker.value}`))
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "mt-3 rounded-lg border border-white/[0.06] bg-black/20 px-3.5 py-3",
					children: [
						/* @__PURE__ */ jsx("h4", {
							className: "text-xs font-semibold uppercase tracking-wide text-mist-400",
							children: "Content credentials"
						}),
						/* @__PURE__ */ jsx("p", {
							className: "mt-1.5 text-sm text-mist-300",
							children: credentialsPresent ? `C2PA / JUMBF marker present${metadata.content_credentials.generator_hint ? `, naming ${metadata.content_credentials.generator_hint}` : ""}.` : "No C2PA content-credentials marker detected."
						}),
						/* @__PURE__ */ jsx("p", {
							className: "mt-1 text-xs leading-relaxed text-mist-500",
							children: credentialsPresent ? "Signature verification is not implemented. A marker can be removed, altered, or forged; treat its presence as an unverified signal." : "A missing marker does not mean the image is real. Many cameras and editing tools do not add one."
						})
					]
				}),
				/* @__PURE__ */ jsx("p", {
					className: "mt-3 text-xs leading-relaxed text-mist-500",
					children: "File metadata is supporting evidence only. It can be edited, copied between files, stripped by social platforms, or forged. Camera EXIF does not automatically lower the AI score, and an editing-software tag does not automatically mean an image is AI-generated."
				}),
				image.downscaled ? /* @__PURE__ */ jsxs("p", {
					className: "mt-2 text-xs leading-relaxed text-mist-500",
					children: [
						"The AI examined a downscaled copy (",
						formatDimensions(image.prepared_width, image.prepared_height),
						",",
						" ",
						formatBytes(image.prepared_bytes),
						") to limit bandwidth and token cost."
					]
				}) : null,
				image.animated ? /* @__PURE__ */ jsxs("p", {
					className: "mt-2 text-xs leading-relaxed text-mist-500",
					children: [
						"Only the first frame of this animated image was analyzed",
						image.frames ? ` (${image.frames} frames detected)` : "",
						"."
					]
				}) : null
			]
		})]
	});
}
// src/components/ResultView.tsx
var CONTENT_TYPE_LABEL = {
	photograph: "Photograph",
	illustration: "Illustration",
	screenshot: "Screenshot",
	meme: "Meme / image macro",
	"3d_render": "3D render",
	mixed_or_unclear: "Mixed or unclear"
};
function ResultView({ result, headingRef, onRetry, onReset }) {
	const { analysis, image, metadata, provider, timing_ms } = result;
	return /* @__PURE__ */ jsxs("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "flex flex-wrap items-start justify-between gap-2",
				children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("p", {
					className: "text-[10px] font-semibold uppercase tracking-[0.2em] text-mint-400",
					children: "Analysis complete"
				}), /* @__PURE__ */ jsx("h2", {
					ref: headingRef,
					tabIndex: -1,
					className: "mt-1 scroll-mt-24 text-xl font-semibold tracking-tight text-mist-100 outline-none",
					children: "Estimated result"
				})] }), /* @__PURE__ */ jsxs("p", {
					className: "max-w-[190px] text-right font-mono text-[10px] leading-relaxed text-mist-600",
					children: [
						provider.name,
						" · ",
						provider.model,
						/* @__PURE__ */ jsx("br", {}),
						Math.max(.1, timing_ms / 1e3).toFixed(1),
						" s round trip"
					]
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "grid gap-5 sm:grid-cols-[minmax(0,240px)_minmax(0,1fr)] sm:items-start",
				children: [/* @__PURE__ */ jsx("div", {
					className: "rounded-xl border border-white/[0.07] bg-black/20 p-4",
					children: /* @__PURE__ */ jsx(Gauge, {
						score: analysis.ai_probability,
						verdictKey: analysis.verdict,
						confidence: analysis.confidence
					})
				}), /* @__PURE__ */ jsxs("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "grid grid-cols-1 gap-2",
							children: [/* @__PURE__ */ jsxs("div", {
								className: "rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2.5",
								children: [/* @__PURE__ */ jsx("p", {
									className: "text-[10px] uppercase tracking-[0.16em] text-mist-500",
									children: "Content type"
								}), /* @__PURE__ */ jsx("p", {
									className: "mt-0.5 text-sm text-mist-100",
									children: CONTENT_TYPE_LABEL[analysis.content_type]
								})]
							}), /* @__PURE__ */ jsxs("div", {
								className: "rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2.5",
								children: [/* @__PURE__ */ jsxs("p", {
									className: "flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] text-mist-500",
									children: ["Likely origin ", /* @__PURE__ */ jsx(InfoIcon, { className: "h-3 w-3" })]
								}), /* @__PURE__ */ jsx("p", {
									className: "mt-0.5 text-sm leading-relaxed text-mist-200",
									children: analysis.likely_source
								})]
							})]
						}),
						/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h3", {
							className: "text-sm font-semibold text-mist-100",
							children: "Plain-English explanation"
						}), /* @__PURE__ */ jsx("p", {
							className: "mt-1.5 text-sm leading-relaxed text-mist-300",
							children: analysis.summary
						})] }),
						analysis.score_floor_applied ? /* @__PURE__ */ jsxs("div", {
							className: "flex gap-2.5 rounded-lg border border-[#f5a742]/30 bg-[#f5a742]/[0.07] px-3.5 py-3",
							children: [/* @__PURE__ */ jsx(AlertIcon, { className: "mt-0.5 h-4 w-4 shrink-0 text-[#ffc774]" }), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("p", {
								className: "text-sm font-medium text-[#ffd79b]",
								children: "Score raised by embedded metadata"
							}), /* @__PURE__ */ jsx("p", {
								className: "mt-0.5 text-xs leading-relaxed text-[#e7c99c]",
								children: "The original file explicitly identifies an AI generator, so the server applied its 95% minimum. File metadata can be altered or forged, so treat this as strong but not conclusive evidence."
							})] })]
						}) : null
					]
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "grid gap-5 border-t border-white/[0.06] pt-5",
				children: [/* @__PURE__ */ jsx(AiEvidenceList, { items: analysis.ai_indicators }), /* @__PURE__ */ jsx(AuthenticityEvidenceList, { items: analysis.authenticity_indicators })]
			}),
			/* @__PURE__ */ jsx(MetadataDetails, {
				metadata,
				image
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "flex flex-col gap-2 border-t border-white/[0.06] pt-4 sm:flex-row sm:items-center",
				children: [
					/* @__PURE__ */ jsxs("button", {
						type: "button",
						onClick: onRetry,
						className: "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-mist-100 transition hover:border-mint-400/40 hover:bg-mint-400/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-400",
						children: [/* @__PURE__ */ jsx(RotateIcon, { className: "h-4 w-4" }), "Retry analysis"]
					}),
					/* @__PURE__ */ jsxs("button", {
						type: "button",
						onClick: onReset,
						className: "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-mint-400 px-4 py-2.5 text-sm font-semibold text-lab-950 transition hover:bg-mint-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-300",
						children: [
							/* @__PURE__ */ jsx(UploadIcon, { className: "h-4 w-4" }),
							"Analyze another image",
							/* @__PURE__ */ jsx(ArrowRightIcon, { className: "h-4 w-4" })
						]
					}),
					/* @__PURE__ */ jsx("p", {
						className: "text-[11px] leading-relaxed text-mist-600 sm:ml-auto sm:max-w-[180px] sm:text-right",
						children: "Retry sends one new AI request. Images are not stored by Verity."
					})
				]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "rounded-lg border border-white/[0.07] bg-white/[0.015] px-3.5 py-3",
				children: /* @__PURE__ */ jsxs("p", {
					className: "text-xs leading-relaxed text-mist-500",
					children: [/* @__PURE__ */ jsx("span", {
						className: "font-medium text-mist-300",
						children: "Caveat:"
					}), " AI images and edited real photographs can be misclassified. This percentage is an estimated likelihood from one model, not a forensic measurement, watermark check, or proof of origin."]
				})
			})
		]
	});
}
// src/components/AnalysisPanel.tsx
var ERROR_TITLES = {
	client_invalid: "This image could not be prepared",
	invalid_file: "Unsupported image",
	unreadable_image: "Image could not be read",
	file_too_large: "Image is too large",
	invalid_request: "Upload problem",
	not_configured: "Analysis is not configured",
	unsupported_model: "The model is not supported",
	auth_failed: "Provider credentials were rejected",
	rate_limited: "Too many requests",
	provider_rate_limit: "Provider rate limit reached",
	busy: "The server is busy",
	cross_origin_blocked: "Request blocked",
	provider_rejected: "The provider rejected the request",
	provider_unreachable: "Could not reach the provider",
	provider_error: "The provider returned an error",
	timeout: "Analysis timed out",
	invalid_model_output: "The AI response could not be used",
	invalid_response: "The server response could not be used",
	network_error: "Connection problem",
	internal_error: "Server error"
};
var ANALYZING_MESSAGES = [
	"Inspecting faces, eyes, and fine facial structure…",
	"Checking hands, accessories, and object boundaries…",
	"Reading small text, logos, and background details…",
	"Weighing shadows, reflections, and scene consistency…",
	"Considering retouching, compression, and editing alternatives…",
	"Validating the structured result on the server…"
];
function AnalysisPanel({ phase, selected, result, error, configState, canAnalyze, headingRef, onAnalyze, onReset }) {
	if (phase === "success" && result) return /* @__PURE__ */ jsx("div", {
		className: "rounded-xl border border-white/[0.07] bg-white/[0.015] p-4 sm:p-5",
		children: /* @__PURE__ */ jsx(ResultView, {
			result,
			headingRef,
			onRetry: onAnalyze,
			onReset
		})
	});
	if (phase === "analyzing") return /* @__PURE__ */ jsx(AnalyzingState, {
		configState,
		headingRef
	});
	if (phase === "error" && error) return /* @__PURE__ */ jsx(ErrorState, {
		error,
		hasPreparedImage: Boolean(selected?.prepared),
		canRetry: error.retryable && Boolean(selected?.prepared),
		configRelated: error.code === "not_configured" || error.code === "unsupported_model" || error.code === "auth_failed",
		onRetry: onAnalyze,
		onReset,
		headingRef
	});
	if (phase === "preparing") return /* @__PURE__ */ jsxs("div", {
		className: "flex min-h-[420px] flex-col items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.015] p-6 text-center",
		children: [
			/* @__PURE__ */ jsx(SpinnerIcon, { className: "h-7 w-7 text-mint-300" }),
			/* @__PURE__ */ jsx("p", {
				className: "mt-4 text-sm font-medium text-mist-200",
				children: "Preparing the image in your browser"
			}),
			/* @__PURE__ */ jsx("p", {
				className: "mt-1 max-w-xs text-xs leading-relaxed text-mist-500",
				children: "Large images are resized to a maximum side of 2560 pixels before upload. The original file is kept for metadata inspection."
			})
		]
	});
	if (phase === "ready" && selected) return /* @__PURE__ */ jsx(ReadyState, {
		selected,
		configState,
		canAnalyze
	});
	return /* @__PURE__ */ jsx(IdleGuide, {});
}
function IdleGuide() {
	return /* @__PURE__ */ jsxs("div", {
		className: "flex min-h-[420px] flex-col rounded-xl border border-white/[0.07] bg-white/[0.015] p-5",
		children: [
			/* @__PURE__ */ jsx("p", {
				className: "text-[10px] font-semibold uppercase tracking-[0.2em] text-mint-400",
				children: "The readout"
			}),
			/* @__PURE__ */ jsx("h2", {
				className: "mt-1 text-lg font-semibold tracking-tight text-mist-100",
				children: "What Verity examines"
			}),
			/* @__PURE__ */ jsx("p", {
				className: "mt-1.5 text-sm leading-relaxed text-mist-400",
				children: "The analysis looks for specific, visible evidence — and for signs that point the other way."
			}),
			/* @__PURE__ */ jsx("ul", {
				className: "mt-5 grid gap-2.5",
				children: [
					{
						icon: EyeIcon,
						title: "Faces and eyes",
						text: "Pupils, catchlights, teeth, ears, hair borders, and skin texture."
					},
					{
						icon: ScanIcon,
						title: "Hands and objects",
						text: "Fingers, jewelry, straps, clothing patterns, and object boundaries."
					},
					{
						icon: FingerprintIcon,
						title: "Text and logos",
						text: "Small signage, brand marks, labels, and repeated letterforms."
					},
					{
						icon: ShieldIcon,
						title: "Light and metadata",
						text: "Shadows, reflections, camera EXIF, editor tags, and C2PA markers."
					}
				].map(({ icon: Icon, title, text }) => /* @__PURE__ */ jsxs("li", {
					className: "flex gap-3 rounded-lg border border-white/[0.05] bg-black/15 px-3 py-2.5",
					children: [/* @__PURE__ */ jsx(Icon, { className: "mt-0.5 h-4 w-4 shrink-0 text-mint-400/80" }), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("p", {
						className: "text-sm font-medium text-mist-200",
						children: title
					}), /* @__PURE__ */ jsx("p", {
						className: "mt-0.5 text-xs leading-relaxed text-mist-500",
						children: text
					})] })]
				}, title))
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "mt-5 border-t border-white/[0.06] pt-4",
				children: [/* @__PURE__ */ jsx("p", {
					className: "text-[10px] font-semibold uppercase tracking-[0.16em] text-mist-500",
					children: "Verdict scale"
				}), /* @__PURE__ */ jsx("dl", {
					className: "mt-2 space-y-1.5",
					children: VERDICT_BANDS.map((band) => /* @__PURE__ */ jsxs("div", {
						className: "flex items-baseline gap-3 text-xs",
						children: [/* @__PURE__ */ jsxs("dt", {
							className: "w-16 shrink-0 font-mono text-[10px] text-mist-500",
							children: [
								band.minScore,
								"–",
								band.maxScore
							]
						}), /* @__PURE__ */ jsx("dd", {
							className: "text-mist-300",
							children: band.label
						})]
					}, band.key))
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "mt-auto flex gap-2.5 rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2.5 pt-3",
				children: [/* @__PURE__ */ jsx(InfoIcon, { className: "mt-0.5 h-4 w-4 shrink-0 text-mist-500" }), /* @__PURE__ */ jsx("p", {
					className: "text-[11px] leading-relaxed text-mist-500",
					children: "Illustrations, screenshots, memes, and 3D renders are common. Non-photographic content is not automatically AI-generated, and no detector is scientifically validated."
				})]
			})
		]
	});
}
function ReadyState({ selected, configState, canAnalyze }) {
	const prepared = selected.prepared;
	return /* @__PURE__ */ jsxs("div", {
		className: "flex min-h-[420px] flex-col rounded-xl border border-white/[0.07] bg-white/[0.015] p-5",
		children: [
			/* @__PURE__ */ jsx("p", {
				className: "text-[10px] font-semibold uppercase tracking-[0.2em] text-mint-400",
				children: "Ready"
			}),
			/* @__PURE__ */ jsx("h2", {
				className: "mt-1 text-lg font-semibold tracking-tight text-mist-100",
				children: "Image prepared"
			}),
			/* @__PURE__ */ jsxs("p", {
				className: "mt-1.5 text-sm leading-relaxed text-mist-400",
				children: [
					"Nothing has been sent yet. Use ",
					/* @__PURE__ */ jsx("span", {
						className: "text-mist-200",
						children: "Analyze image"
					}),
					" to start one AI vision request."
				]
			}),
			/* @__PURE__ */ jsx("ol", {
				className: "mt-5 space-y-3",
				children: [
					"The browser resizes oversized images to 2560 px and keeps a copy of the original.",
					"The server validates the real file bytes, reads metadata, and applies size limits.",
					"The configured vision model inspects the prepared image and returns structured JSON.",
					"The server validates that JSON, applies the metadata floor, and computes the verdict."
				].map((step, index) => /* @__PURE__ */ jsxs("li", {
					className: "flex gap-3",
					children: [/* @__PURE__ */ jsx("span", {
						className: "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] font-mono text-[10px] text-mint-300",
						children: index + 1
					}), /* @__PURE__ */ jsx("p", {
						className: "pt-0.5 text-xs leading-relaxed text-mist-400",
						children: step
					})]
				}, step))
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "mt-5 rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2.5",
				children: [/* @__PURE__ */ jsx("p", {
					className: "text-[10px] uppercase tracking-wide text-mist-500",
					children: "Model"
				}), /* @__PURE__ */ jsx("p", {
					className: "mt-0.5 break-words font-mono text-xs text-mist-300",
					children: configState.status === "ready" && configState.config.configured ? `${configState.config.provider} · ${configState.config.model}` : configState.status === "failed" ? "Server configuration could not be verified" : "Checking configuration…"
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "mt-auto pt-4",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "flex gap-2.5 rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2.5",
						children: [/* @__PURE__ */ jsx(ShieldIcon, { className: "mt-0.5 h-4 w-4 shrink-0 text-mint-400/80" }), /* @__PURE__ */ jsx("p", {
							className: "text-[11px] leading-relaxed text-mist-500",
							children: "The original file and a downscaled JPEG are sent to the Verity server. The server sends the prepared JPEG plus a curated metadata summary (camera make and model, software, capture date, generator markers, C2PA status) to the AI provider. GPS coordinates are withheld, and uploads are not persisted."
						})]
					}),
					!canAnalyze ? /* @__PURE__ */ jsxs("p", {
						className: "mt-2 flex items-center gap-1.5 text-[11px] text-[#e7c99c]",
						children: [/* @__PURE__ */ jsx(AlertIcon, { className: "h-3.5 w-3.5" }), " Analysis is unavailable until the server configuration is fixed."]
					}) : null,
					/* @__PURE__ */ jsxs("p", {
						className: "mt-2 text-center text-[11px] text-mist-600",
						children: [
							"Prepared at ",
							prepared?.width ?? 0,
							" × ",
							prepared?.height ?? 0,
							" px"
						]
					})
				]
			})
		]
	});
}
function AnalyzingState({ configState, headingRef }) {
	const [messageIndex, setMessageIndex] = useState(0);
	useEffect(() => {
		const interval = setInterval(() => {
			setMessageIndex((current) => (current + 1) % ANALYZING_MESSAGES.length);
		}, 3200);
		return () => clearInterval(interval);
	}, []);
	return /* @__PURE__ */ jsxs("div", {
		className: "flex min-h-[420px] flex-col rounded-xl border border-white/[0.07] bg-white/[0.015] p-5",
		role: "status",
		"aria-live": "polite",
		children: [
			/* @__PURE__ */ jsx("p", {
				className: "text-[10px] font-semibold uppercase tracking-[0.2em] text-mint-400",
				children: "Working"
			}),
			/* @__PURE__ */ jsx("h2", {
				ref: headingRef,
				tabIndex: -1,
				className: "mt-1 scroll-mt-24 text-lg font-semibold tracking-tight text-mist-100 outline-none",
				children: "Analyzing the image"
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "mt-8 flex flex-1 flex-col items-center justify-center text-center",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "relative flex h-28 w-28 items-center justify-center",
						children: [
							/* @__PURE__ */ jsx("span", { className: "absolute inset-0 rounded-full border border-mint-400/20" }),
							/* @__PURE__ */ jsx("span", { className: "absolute inset-3 rounded-full border border-mint-400/10" }),
							/* @__PURE__ */ jsx("span", { className: "absolute inset-0 animate-ping rounded-full border border-mint-400/10" }),
							/* @__PURE__ */ jsx(ScanIcon, { className: "h-11 w-11 text-mint-300" })
						]
					}),
					/* @__PURE__ */ jsx("p", {
						className: "mt-6 text-sm font-medium text-mist-200",
						children: "Analysis in progress"
					}),
					/* @__PURE__ */ jsx("p", {
						className: "mt-2 min-h-[2.5rem] max-w-xs text-xs leading-relaxed text-mist-500",
						"aria-hidden": "true",
						children: ANALYZING_MESSAGES[messageIndex]
					}),
					/* @__PURE__ */ jsx("div", {
						className: "mt-5 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-white/[0.06]",
						children: /* @__PURE__ */ jsx("div", { className: "indeterminate-bar h-full w-1/3 rounded-full bg-mint-400/80" })
					}),
					/* @__PURE__ */ jsx("p", {
						className: "mt-4 max-w-xs text-[11px] leading-relaxed text-mist-600",
						children: configState.status === "ready" && configState.config.configured ? `${configState.config.provider} · ${configState.config.model}` : "A server-side vision model is reviewing the image."
					})
				]
			}),
			/* @__PURE__ */ jsx("p", {
				className: "mt-6 rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2.5 text-[11px] leading-relaxed text-mist-500",
				children: "The model is asked to cite only visible evidence and to weigh editing, compression, and retouching as alternative explanations. You can replace the image to cancel this request."
			})
		]
	});
}
function ErrorState({ error, hasPreparedImage, canRetry, configRelated, onRetry, onReset, headingRef }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "flex min-h-[420px] flex-col rounded-xl border border-[#ff6b6b]/20 bg-[#ff6b6b]/[0.035] p-5",
		role: "alert",
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "flex h-10 w-10 items-center justify-center rounded-lg border border-[#ff6b6b]/25 bg-[#ff6b6b]/10 text-[#ffb4b4]",
				children: /* @__PURE__ */ jsx(AlertIcon, { className: "h-5 w-5" })
			}),
			/* @__PURE__ */ jsx("h2", {
				ref: headingRef,
				tabIndex: -1,
				className: "mt-4 scroll-mt-24 text-lg font-semibold tracking-tight text-mist-100 outline-none",
				children: ERROR_TITLES[error.code]
			}),
			/* @__PURE__ */ jsx("p", {
				className: "mt-2 text-sm leading-relaxed text-mist-300",
				children: error.message
			}),
			configRelated ? /* @__PURE__ */ jsx("p", {
				className: "mt-3 rounded-lg border border-[#f5a742]/20 bg-[#f5a742]/[0.06] px-3 py-2 text-xs leading-relaxed text-[#e7c99c]",
				children: "This is a server configuration issue, not an image problem. Update the environment variables and restart the server."
			}) : null,
			error.code === "rate_limited" || error.code === "provider_rate_limit" ? /* @__PURE__ */ jsx("p", {
				className: "mt-3 text-xs leading-relaxed text-mist-500",
				children: "No retry happens automatically. Use the retry button only when you want to send another request."
			}) : null,
			/* @__PURE__ */ jsxs("div", {
				className: "mt-auto flex flex-col gap-2 border-t border-white/[0.06] pt-4 sm:flex-row",
				children: [canRetry && hasPreparedImage ? /* @__PURE__ */ jsxs("button", {
					type: "button",
					onClick: onRetry,
					className: "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-mint-400 px-4 py-2.5 text-sm font-semibold text-lab-950 transition hover:bg-mint-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-300",
					"data-testid": "retry-button",
					children: [/* @__PURE__ */ jsx(RotateIcon, { className: "h-4 w-4" }), " Try again"]
				}) : null, /* @__PURE__ */ jsxs("button", {
					type: "button",
					onClick: onReset,
					className: "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-mist-100 transition hover:border-white/20 hover:bg-white/[0.07]",
					children: [hasPreparedImage ? "Analyze another image" : "Start over", /* @__PURE__ */ jsx(ArrowRightIcon, { className: "h-4 w-4" })]
				})]
			}),
			/* @__PURE__ */ jsx("p", {
				className: "mt-3 text-[11px] leading-relaxed text-mist-600",
				children: "Retry sends one new request when you choose it. Failed uploads are not retried automatically."
			})
		]
	});
}
// src/components/ConfigBanner.tsx
function ConfigBanner({ configState, onRefresh }) {
	if (configState.status === "loading") return null;
	if (configState.status === "ready" && configState.config.capability.usable) return null;
	if (configState.status === "failed") return /* @__PURE__ */ jsxs("div", {
		className: "mb-5 flex flex-col gap-3 rounded-xl border border-[#f5a742]/25 bg-[#f5a742]/[0.06] p-4 sm:flex-row sm:items-start",
		children: [
			/* @__PURE__ */ jsx(AlertIcon, { className: "h-5 w-5 shrink-0 text-[#ffc774]" }),
			/* @__PURE__ */ jsxs("div", {
				className: "min-w-0 flex-1",
				children: [/* @__PURE__ */ jsx("p", {
					className: "text-sm font-semibold text-[#ffd79b]",
					children: "Could not verify the server configuration"
				}), /* @__PURE__ */ jsx("p", {
					className: "mt-1 text-sm leading-relaxed text-[#e7c99c]",
					children: configState.message
				})]
			}),
			/* @__PURE__ */ jsxs("button", {
				type: "button",
				onClick: onRefresh,
				className: "inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-[#f5a742]/30 px-3 py-1.5 text-xs font-medium text-[#ffd79b] hover:bg-[#f5a742]/10",
				children: [/* @__PURE__ */ jsx(RotateIcon, { className: "h-3.5 w-3.5" }), " Check again"]
			})
		]
	});
	const config = configState.config;
	const capability = config.capability;
	const heading = capability.state === "auth_failed" ? "Provider credentials were rejected" : capability.state === "unsupported" ? "The configured model is not supported" : capability.state === "unverified" ? "Model capabilities could not be verified" : "Analysis is not configured";
	return /* @__PURE__ */ jsxs("div", {
		role: "alert",
		className: "mb-5 flex flex-col gap-3 rounded-xl border border-[#f5a742]/25 bg-[#f5a742]/[0.06] p-4 sm:flex-row sm:items-start",
		children: [
			/* @__PURE__ */ jsx(AlertIcon, { className: "h-5 w-5 shrink-0 text-[#ffc774]" }),
			/* @__PURE__ */ jsxs("div", {
				className: "min-w-0 flex-1",
				children: [
					/* @__PURE__ */ jsx("p", {
						className: "text-sm font-semibold text-[#ffd79b]",
						children: heading
					}),
					/* @__PURE__ */ jsx("p", {
						className: "mt-1 text-sm leading-relaxed text-[#e7c99c]",
						children: capability.message
					}),
					config.missing.length > 0 ? /* @__PURE__ */ jsxs("div", {
						className: "mt-2 flex flex-wrap items-center gap-1.5",
						children: [/* @__PURE__ */ jsx("span", {
							className: "text-xs text-[#e7c99c]",
							children: "Missing:"
						}), config.missing.map((name) => /* @__PURE__ */ jsx("code", {
							className: "rounded border border-white/10 bg-black/25 px-1.5 py-0.5 font-mono text-[11px] text-[#ffd79b]",
							children: name
						}, name))]
					}) : null,
					/* @__PURE__ */ jsxs("p", {
						className: "mt-2 text-xs leading-relaxed text-[#c9ad85]",
						children: [
							"Configuration lives in server-side environment variables. Copy ",
							/* @__PURE__ */ jsx("code", { children: ".env.example" }),
							" to",
							" ",
							/* @__PURE__ */ jsx("code", { children: ".env" }),
							", add provider credentials, and restart the server. No analysis is run and no mock result is shown while configuration is missing."
						]
					})
				]
			}),
			/* @__PURE__ */ jsxs("button", {
				type: "button",
				onClick: onRefresh,
				className: "inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-[#f5a742]/30 px-3 py-1.5 text-xs font-medium text-[#ffd79b] hover:bg-[#f5a742]/10",
				children: [/* @__PURE__ */ jsx(RotateIcon, { className: "h-3.5 w-3.5" }), " Check again"]
			})
		]
	});
}
// src/components/UploadPanel.tsx
function UploadPanel({ selected, phase, canAnalyze, configBlocker, onFile, onAnalyze, onReset }) {
	const inputRef = useRef(null);
	const [dragActive, setDragActive] = useState(false);
	const [previewBroken, setPreviewBroken] = useState(false);
	const dragDepth = useRef(0);
	useEffect(() => {
		setPreviewBroken(false);
	}, [selected?.previewUrl]);
	function openPicker() {
		inputRef.current?.click();
	}
	function handleInput(event) {
		const file = event.target.files?.[0];
		event.target.value = "";
		if (file) onFile(file);
	}
	function handleDrop(event) {
		event.preventDefault();
		dragDepth.current = 0;
		setDragActive(false);
		const file = event.dataTransfer.files?.[0];
		if (file) onFile(file);
	}
	function handleDragEnter(event) {
		event.preventDefault();
		dragDepth.current += 1;
		setDragActive(true);
	}
	function handleDragLeave(event) {
		event.preventDefault();
		dragDepth.current = Math.max(0, dragDepth.current - 1);
		if (dragDepth.current === 0) setDragActive(false);
	}
	const analyzing = phase === "analyzing";
	const preparing = phase === "preparing";
	return /* @__PURE__ */ jsxs("div", {
		className: `relative flex min-h-[420px] flex-col rounded-xl border border-white/[0.07] bg-black/20 transition ${dragActive ? "ring-2 ring-mint-400/60" : ""}`,
		onDragEnter: handleDragEnter,
		onDragOver: (event) => event.preventDefault(),
		onDragLeave: handleDragLeave,
		onDrop: handleDrop,
		"data-testid": "dropzone",
		children: [
			/* @__PURE__ */ jsx("input", {
				ref: inputRef,
				type: "file",
				accept: `${ACCEPTED_IMAGE_TYPES.join(",")},.jpg,.jpeg,.png,.webp,.gif`,
				className: "sr-only",
				onChange: handleInput,
				"aria-label": "Choose an image file",
				"data-testid": "file-input"
			}),
			!selected ? /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsxs("div", {
				className: "flex flex-1 flex-col items-center justify-center px-6 py-10 text-center",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "relative mb-5 flex h-20 w-20 items-center justify-center rounded-2xl border border-mint-400/20 bg-mint-400/[0.06] text-mint-300",
						children: [/* @__PURE__ */ jsx(ScanIcon, { className: "h-9 w-9" }), /* @__PURE__ */ jsx("span", { className: "absolute inset-0 rounded-2xl border border-mint-400/10" })]
					}),
					/* @__PURE__ */ jsx("h2", {
						className: "text-lg font-semibold tracking-tight text-mist-100",
						children: "Drop an image to examine"
					}),
					/* @__PURE__ */ jsx("p", {
						className: "mt-1.5 max-w-sm text-sm leading-relaxed text-mist-400",
						children: "Faces, hands, text, boundaries, light, and file metadata are checked for mixed signals."
					}),
					/* @__PURE__ */ jsxs("button", {
						type: "button",
						onClick: openPicker,
						className: "mt-5 inline-flex items-center gap-2 rounded-lg bg-mint-400 px-4 py-2.5 text-sm font-semibold text-lab-950 transition hover:bg-mint-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-300",
						children: [/* @__PURE__ */ jsx(UploadIcon, { className: "h-4 w-4" }), "Choose an image"]
					}),
					/* @__PURE__ */ jsxs("p", {
						className: "mt-3 text-xs text-mist-500",
						children: [
							"or press ",
							/* @__PURE__ */ jsx("kbd", {
								className: "rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px]",
								children: "Ctrl"
							}),
							" / ",
							/* @__PURE__ */ jsx("kbd", {
								className: "rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px]",
								children: "⌘"
							}),
							" + ",
							/* @__PURE__ */ jsx("kbd", {
								className: "rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px]",
								children: "V"
							}),
							" ",
							"to paste"
						]
					})
				]
			}), /* @__PURE__ */ jsxs("div", {
				className: "border-t border-white/[0.06] px-5 py-4",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-mist-500",
					children: [
						/* @__PURE__ */ jsxs("span", {
							className: "inline-flex items-center gap-1.5",
							children: [/* @__PURE__ */ jsx("span", { className: "h-1.5 w-1.5 rounded-full bg-mint-400/80" }), "JPG · PNG · WebP · GIF"]
						}),
						/* @__PURE__ */ jsxs("span", { children: [
							"Up to ",
							Math.round(MAX_ORIGINAL_BYTES / 1048576),
							" MB"
						] }),
						/* @__PURE__ */ jsx("span", { children: "Animated GIF: first frame only" })
					]
				}), /* @__PURE__ */ jsx("p", {
					className: "mt-2 text-[11px] leading-relaxed text-mist-600",
					children: "Images and a curated metadata summary are sent to the configured AI provider for analysis. Verity does not store uploads, and GPS coordinates are not forwarded."
				})]
			})] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
				/* @__PURE__ */ jsxs("div", {
					className: "flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-3",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "flex min-w-0 items-center gap-2",
						children: [/* @__PURE__ */ jsxs("span", {
							className: "inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10px] uppercase tracking-wide text-mist-400",
							children: [/* @__PURE__ */ jsx("span", { className: "h-1 w-1 rounded-full bg-mint-400" }), selected.prepared ? "Ready" : preparing ? "Preparing" : "Unreadable"]
						}), /* @__PURE__ */ jsx("span", {
							className: "truncate text-xs text-mist-500",
							title: selected.file.name,
							children: selected.file.name || "Uploaded image"
						})]
					}), /* @__PURE__ */ jsxs("div", {
						className: "flex items-center gap-1.5",
						children: [/* @__PURE__ */ jsx("button", {
							type: "button",
							onClick: openPicker,
							className: "rounded-md border border-white/10 px-2.5 py-1 text-[11px] font-medium text-mist-300 transition hover:border-white/20 hover:text-mist-100",
							children: "Replace"
						}), /* @__PURE__ */ jsx("button", {
							type: "button",
							onClick: onReset,
							className: "rounded-md px-2 py-1 text-[11px] text-mist-500 transition hover:text-mist-200",
							children: "Remove"
						})]
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "relative flex flex-1 items-center justify-center overflow-hidden bg-[#080b0a] p-3",
					children: [
						previewBroken ? /* @__PURE__ */ jsx("div", {
							className: "flex h-64 max-h-[52vh] w-full items-center justify-center rounded-lg border border-dashed border-white/10 text-sm text-mist-500",
							children: "Preview unavailable. The file may be unreadable."
						}) : /* @__PURE__ */ jsx("img", {
							src: selected.previewUrl,
							alt: "Preview of the uploaded image",
							className: "max-h-[52vh] w-auto max-w-full rounded-lg object-contain shadow-2xl shadow-black/40",
							onError: () => setPreviewBroken(true),
							"data-testid": "image-preview"
						}),
						analyzing ? /* @__PURE__ */ jsxs("div", {
							className: "pointer-events-none absolute inset-0 overflow-hidden rounded-lg bg-lab-950/20",
							children: [/* @__PURE__ */ jsx("div", { className: "scan-line absolute inset-x-0 h-24 bg-gradient-to-b from-transparent via-mint-400/20 to-transparent" }), /* @__PURE__ */ jsxs("div", {
								className: "absolute inset-x-3 bottom-3 flex items-center gap-2 rounded-md border border-mint-400/25 bg-lab-950/80 px-2.5 py-1.5 backdrop-blur",
								children: [/* @__PURE__ */ jsx(SpinnerIcon, { className: "h-3.5 w-3.5 text-mint-300" }), /* @__PURE__ */ jsx("span", {
									className: "text-[11px] font-medium text-mint-200",
									children: "Examining visual evidence"
								})]
							})]
						}) : null,
						preparing ? /* @__PURE__ */ jsx("div", {
							className: "absolute inset-0 flex items-center justify-center bg-lab-950/60 backdrop-blur-sm",
							children: /* @__PURE__ */ jsxs("div", {
								className: "flex items-center gap-2 rounded-lg border border-white/10 bg-lab-900/90 px-3 py-2 text-xs text-mist-200",
								children: [/* @__PURE__ */ jsx(SpinnerIcon, { className: "h-4 w-4 text-mint-300" }), "Preparing image in your browser…"]
							})
						}) : null
					]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "space-y-3 border-t border-white/[0.06] px-4 py-4",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-mist-500",
							children: [/* @__PURE__ */ jsx("span", { children: formatBytes(selected.file.size) }), selected.prepared ? /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx("span", { children: formatDimensions(selected.prepared.originalWidth, selected.prepared.originalHeight) }), selected.prepared.downscaled ? /* @__PURE__ */ jsxs("span", {
								className: "text-mint-500",
								children: ["resized to ", formatDimensions(selected.prepared.width, selected.prepared.height)]
							}) : null] }) : null]
						}),
						selected.prepared?.animated ? /* @__PURE__ */ jsxs("p", {
							className: "rounded-md border border-[#8da4bd]/20 bg-[#8da4bd]/[0.06] px-2.5 py-2 text-[11px] leading-relaxed text-[#d1dbe7]",
							children: [
								"Animated ",
								selected.prepared.format === "gif" ? "GIF" : "image",
								" — only the first frame is analyzed."
							]
						}) : null,
						/* @__PURE__ */ jsx("button", {
							type: "button",
							onClick: onAnalyze,
							disabled: !canAnalyze || analyzing,
							title: configBlocker ?? void 0,
							className: "inline-flex w-full items-center justify-center gap-2 rounded-lg bg-mint-400 px-4 py-3 text-sm font-semibold text-lab-950 transition hover:bg-mint-300 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-mist-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint-300",
							"data-testid": "analyze-button",
							children: analyzing ? /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(SpinnerIcon, { className: "h-4 w-4" }), " Analyzing image…"] }) : preparing ? /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(SpinnerIcon, { className: "h-4 w-4" }), " Preparing image…"] }) : /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(SparkIcon, { className: "h-4 w-4" }), " Analyze image"] })
						}),
						/* @__PURE__ */ jsx("p", {
							className: "text-center text-[11px] leading-relaxed text-mist-600",
							children: configBlocker ? "Analysis is unavailable until the server configuration is fixed." : "This runs one AI vision request on the server and usually takes 10–40 seconds."
						})
					]
				})
			] }),
			dragActive ? /* @__PURE__ */ jsx("div", {
				className: "pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-xl border-2 border-dashed border-mint-400/70 bg-lab-950/85",
				children: /* @__PURE__ */ jsxs("div", {
					className: "flex flex-col items-center gap-2 text-mint-200",
					children: [/* @__PURE__ */ jsx(UploadIcon, { className: "h-8 w-8" }), /* @__PURE__ */ jsxs("span", {
						className: "text-sm font-semibold",
						children: ["Drop to ", selected ? "replace" : "analyze"]
					})]
				})
			}) : null
		]
	});
}
// src/lib/client/analyze-request.ts
var AnalysisRequestError = class extends Error {
	toolError;
	constructor(toolError) {
		super(toolError.message);
		this.name = "AnalysisRequestError";
		this.toolError = toolError;
	}
};
async function postAnalysis(files, signal) {
	const form = new FormData();
	form.append("original", files.original, files.original.name || "image");
	form.append("prepared", files.prepared, "prepared.jpg");
	let response;
	try {
		response = await fetch("/api/analyze", {
			method: "POST",
			body: form,
			signal,
			headers: { accept: "application/json" }
		});
	} catch (error) {
		if (error instanceof DOMException && error.name === "AbortError") throw error;
		throw new AnalysisRequestError({
			code: "network_error",
			message: "Could not reach the Verity server. Check your connection and try again.",
			retryable: true
		});
	}
	let body;
	try {
		body = await response.json();
	} catch {
		throw new AnalysisRequestError({
			code: "invalid_response",
			message: response.status === 413 ? "The upload was too large for the server." : "The server returned an unreadable response. Try again.",
			retryable: response.status >= 500
		});
	}
	if (!response.ok) {
		const parsedError = analysisErrorSchema.safeParse(body);
		if (parsedError.success) {
			const detail = parsedError.data.error;
			throw new AnalysisRequestError({
				code: detail.code,
				message: withRetryHint(detail.message, detail.retry_after_ms),
				retryable: detail.retryable,
				retryAfterMs: detail.retry_after_ms
			});
		}
		throw new AnalysisRequestError({
			code: "network_error",
			message: `The server could not complete the analysis (HTTP ${response.status}). Try again.`,
			retryable: response.status >= 500
		});
	}
	const parsed = analysisResponseSchema.safeParse(body);
	if (!parsed.success) throw new AnalysisRequestError({
		code: "invalid_response",
		message: "The server returned an analysis that failed validation. Please try again.",
		retryable: true
	});
	return parsed.data;
}
function withRetryHint(message, retryAfterMs) {
	if (retryAfterMs === void 0) return message;
	const seconds = Math.max(1, Math.ceil(retryAfterMs / 1e3));
	return `${message} Try again in about ${seconds} second${seconds === 1 ? "" : "s"}.`;
}
// src/lib/client/prepare-image.ts
var MAX_PIXELS = 1e8;
var PreparationError = class extends Error {
	constructor(message) {
		super(message);
		this.name = "PreparationError";
	}
};
async function prepareImageFile(file) {
	if (file.size === 0) throw new PreparationError("This file is empty.");
	if (file.size > 26214400) throw new PreparationError("Images must be 25 MB or smaller.");
	const header = new Uint8Array(await file.slice(0, 32).arrayBuffer());
	const format = sniffImageFormat(header);
	if (!format) throw new PreparationError("That file is not a supported image. Use a JPG, PNG, WebP, or GIF.");
	let animation = {
		animated: false,
		frames: null
	};
	if (format !== "jpeg") {
		const fullBytes = new Uint8Array(await file.arrayBuffer());
		animation = inspectAnimation(fullBytes, format);
	}
	const source = await decodeSource(file);
	try {
		if (source.width < 1 || source.height < 1) throw new PreparationError("The image has invalid dimensions.");
		if (source.width * source.height > MAX_PIXELS) throw new PreparationError("This image has too many pixels to process in the browser.");
		const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(source.width, source.height));
		const width = Math.max(1, Math.round(source.width * scale));
		const height = Math.max(1, Math.round(source.height * scale));
		const canvas = document.createElement("canvas");
		canvas.width = width;
		canvas.height = height;
		const context = canvas.getContext("2d");
		if (!context) throw new PreparationError("This browser could not prepare the image for analysis.");
		context.fillStyle = "#ffffff";
		context.fillRect(0, 0, width, height);
		context.imageSmoothingEnabled = true;
		context.imageSmoothingQuality = "high";
		context.drawImage(source.image, 0, 0, width, height);
		const blob = await canvasToJpeg(canvas);
		if (blob.size === 0) throw new PreparationError("The browser could not encode the prepared image.");
		return {
			blob,
			format,
			width,
			height,
			originalWidth: source.width,
			originalHeight: source.height,
			downscaled: scale < 1,
			animated: animation.animated,
			frames: animation.frames
		};
	} finally {
		source.close();
	}
}
async function decodeSource(file) {
	if (typeof createImageBitmap === "function") try {
		const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
		return {
			image: bitmap,
			width: bitmap.width,
			height: bitmap.height,
			close: () => bitmap.close()
		};
	} catch {
		try {
			const bitmap = await createImageBitmap(file);
			return {
				image: bitmap,
				width: bitmap.width,
				height: bitmap.height,
				close: () => bitmap.close()
			};
		} catch {}
	}
	const url = URL.createObjectURL(file);
	try {
		const image = new Image();
		image.decoding = "async";
		image.src = url;
		await image.decode();
		return {
			image,
			width: image.naturalWidth,
			height: image.naturalHeight,
			close: () => URL.revokeObjectURL(url)
		};
	} catch {
		URL.revokeObjectURL(url);
		throw new PreparationError("The image could not be decoded. It may be corrupt or use an unsupported encoding.");
	}
}
function canvasToJpeg(canvas) {
	return new Promise((resolve, reject) => {
		canvas.toBlob((blob) => {
			if (blob) resolve(blob);
			else reject(new PreparationError("The browser could not encode the prepared image."));
		}, "image/jpeg", .9);
	});
}
// src/hooks/useAnalyzer.ts
var CLIENT_TIMEOUT_MS = 2e5;
function useAnalyzer() {
	const [phase, setPhase] = useState("idle");
	const [selected, setSelected] = useState(null);
	const [result, setResult] = useState(null);
	const [error, setError] = useState(null);
	const [configState, setConfigState] = useState({ status: "loading" });
	const runIdRef = useRef(0);
	const abortRef = useRef(null);
	const selectedRef = useRef(null);
	const configAbortRef = useRef(null);
	useEffect(() => {
		selectedRef.current = selected;
	}, [selected]);
	const loadConfig = useCallback(async () => {
		configAbortRef.current?.abort();
		const controller = new AbortController();
		configAbortRef.current = controller;
		setConfigState((current) => current.status === "ready" ? current : { status: "loading" });
		try {
			const response = await fetch("/api/config", {
				headers: { accept: "application/json" },
				signal: controller.signal
			});
			if (!response.ok) throw new Error("config request failed");
			const parsed = publicConfigSchema.safeParse(await response.json());
			if (!parsed.success) throw new Error("config response was invalid");
			setConfigState({
				status: "ready",
				config: parsed.data
			});
		} catch {
			if (controller.signal.aborted) return;
			setConfigState({
				status: "failed",
				message: "Could not verify the server configuration. You can still try an analysis."
			});
		}
	}, []);
	useEffect(() => {
		loadConfig();
		return () => {
			configAbortRef.current?.abort();
			abortRef.current?.abort();
			runIdRef.current += 1;
			if (selectedRef.current) URL.revokeObjectURL(selectedRef.current.previewUrl);
		};
	}, [loadConfig]);
	const selectFile = useCallback(async (file) => {
		const runId = ++runIdRef.current;
		abortRef.current?.abort();
		abortRef.current = null;
		if (selectedRef.current) URL.revokeObjectURL(selectedRef.current.previewUrl);
		const initial = {
			file,
			previewUrl: URL.createObjectURL(file),
			prepared: null
		};
		selectedRef.current = initial;
		setSelected(initial);
		setResult(null);
		setError(null);
		setPhase("preparing");
		try {
			const prepared = await prepareImageFile(file);
			if (runId !== runIdRef.current) return;
			const next = {
				...initial,
				prepared
			};
			selectedRef.current = next;
			setSelected(next);
			setPhase("ready");
		} catch (preparationError) {
			if (runId !== runIdRef.current) return;
			setError({
				code: "client_invalid",
				message: preparationError instanceof PreparationError ? preparationError.message : "This image could not be prepared in the browser. Try another file.",
				retryable: false
			});
			setPhase("error");
		}
	}, []);
	const analyze = useCallback(async () => {
		const current = selectedRef.current;
		if (!current?.prepared) return;
		if (configState.status === "ready" && !configState.config.capability.usable) {
			setError({
				code: "not_configured",
				message: configState.config.capability.message,
				retryable: false
			});
			setPhase("error");
			return;
		}
		const runId = ++runIdRef.current;
		abortRef.current?.abort();
		const controller = new AbortController();
		abortRef.current = controller;
		let timedOut = false;
		const timeout = setTimeout(() => {
			timedOut = true;
			controller.abort();
		}, CLIENT_TIMEOUT_MS);
		setPhase("analyzing");
		setError(null);
		setResult(null);
		try {
			const response = await postAnalysis({
				original: current.file,
				prepared: current.prepared.blob
			}, controller.signal);
			if (runId !== runIdRef.current) return;
			setResult(response);
			setPhase("success");
		} catch (requestError) {
			if (runId !== runIdRef.current) return;
			if (timedOut) {
				setError({
					code: "timeout",
					message: "The analysis took too long to finish. Try again.",
					retryable: true
				});
				setPhase("error");
				return;
			}
			if (requestError instanceof DOMException && requestError.name === "AbortError") return;
			if (requestError instanceof AnalysisRequestError) {
				setError(requestError.toolError);
				setPhase("error");
				if (requestError.toolError.code === "not_configured" || requestError.toolError.code === "unsupported_model" || requestError.toolError.code === "auth_failed") loadConfig();
				return;
			}
			setError({
				code: "network_error",
				message: "Something went wrong while contacting the analysis service. Try again.",
				retryable: true
			});
			setPhase("error");
		} finally {
			clearTimeout(timeout);
			if (abortRef.current === controller) abortRef.current = null;
		}
	}, [configState, loadConfig]);
	const reset = useCallback(() => {
		runIdRef.current += 1;
		abortRef.current?.abort();
		abortRef.current = null;
		if (selectedRef.current) URL.revokeObjectURL(selectedRef.current.previewUrl);
		selectedRef.current = null;
		setSelected(null);
		setResult(null);
		setError(null);
		setPhase("idle");
	}, []);
	const canAnalyze = phase === "ready" && Boolean(selected?.prepared) && !(configState.status === "ready" && !configState.config.capability.usable);
	return {
		phase,
		selected,
		result,
		error,
		configState,
		configBlocker: configState.status === "ready" && !configState.config.capability.usable ? configState.config.capability.message : null,
		canAnalyze,
		selectFile,
		analyze,
		reset,
		refreshConfig: loadConfig
	};
}
// src/routes/index.tsx?tsr-split=component
var STATUS_VIEW = {
	verified: {
		label: "Model verified",
		dot: "bg-mint-400"
	},
	unverified: {
		label: "Model unverified",
		dot: "bg-[#f5a742]"
	},
	needs_config: {
		label: "Needs configuration",
		dot: "bg-[#f5a742]"
	},
	checking: {
		label: "Checking configuration",
		dot: "bg-mist-500"
	},
	unreachable: {
		label: "Configuration unverified",
		dot: "bg-[#f5a742]"
	}
};
function HomePage() {
	const { phase, selected, result, error, configState, configBlocker, canAnalyze, selectFile, analyze, reset, refreshConfig } = useAnalyzer();
	const headingRef = useRef(null);
	useEffect(() => {
		function handlePaste(event) {
			const target = event.target;
			if (target?.isContentEditable || target instanceof HTMLTextAreaElement) return;
			if (target instanceof HTMLInputElement && target.type === "text") return;
			const file = imageFromClipboard(event.clipboardData);
			if (!file) return;
			event.preventDefault();
			selectFile(file);
		}
		window.addEventListener("paste", handlePaste);
		return () => window.removeEventListener("paste", handlePaste);
	}, [selectFile]);
	useEffect(() => {
		if (phase !== "success" && phase !== "error") return;
		const timer = window.setTimeout(() => headingRef.current?.focus(), 80);
		return () => window.clearTimeout(timer);
	}, [phase]);
	const status = STATUS_VIEW[configState.status === "loading" ? "checking" : configState.status === "failed" ? "unreachable" : !configState.config.capability.usable ? "needs_config" : configState.config.capability.state === "verified" ? "verified" : "unverified"];
	const verdictLabel = result && (VERDICT_BANDS.find((band) => band.key === result.analysis.verdict)?.label ?? "");
	const announcement = phase === "analyzing" ? "Analysis started. The image is being reviewed by the configured vision model." : phase === "success" && result ? `Analysis complete. Estimated ${result.analysis.ai_probability} percent likelihood of being AI-generated. Verdict: ${verdictLabel}.` : "";
	const limits = configState.status === "ready" ? configState.config.limits : null;
	const rateLimitMinutes = limits ? Math.round(limits.rate_limit_window_seconds / 60) : null;
	return /* @__PURE__ */ jsxs("div", {
		className: "flex min-h-dvh flex-col",
		children: [
			/* @__PURE__ */ jsx("a", {
				href: "#tool",
				className: "sr-only rounded-md bg-mint-400 px-3 py-2 text-sm font-semibold text-lab-950 focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50",
				children: "Skip to the tool"
			}),
			/* @__PURE__ */ jsx("header", {
				className: "border-b border-white/[0.06]",
				children: /* @__PURE__ */ jsxs("div", {
					className: "mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ jsx(BrandMark, { className: "h-9 w-9 text-mint-400" }), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("p", {
							className: "text-base font-semibold tracking-[0.14em] text-mist-100",
							children: "VERITY"
						}), /* @__PURE__ */ jsx("p", {
							className: "-mt-0.5 text-[11px] tracking-wide text-mist-500",
							children: "Image forensics assistant"
						})] })]
					}), /* @__PURE__ */ jsxs("div", {
						className: "flex items-center gap-4",
						children: [/* @__PURE__ */ jsx("a", {
							href: "#method",
							className: "hidden text-xs text-mist-400 transition hover:text-mist-100 sm:block",
							children: "Method & limits"
						}), /* @__PURE__ */ jsxs("div", {
							className: "flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5",
							title: configState.status === "ready" && configState.config.configured ? `${configState.config.provider} · ${configState.config.model}` : void 0,
							children: [/* @__PURE__ */ jsx("span", {
								className: `h-1.5 w-1.5 rounded-full ${status.dot}`,
								"aria-hidden": "true"
							}), /* @__PURE__ */ jsx("span", {
								className: "text-[11px] font-medium text-mist-300",
								children: status.label
							})]
						})]
					})]
				})
			}),
			/* @__PURE__ */ jsxs("main", {
				id: "tool",
				className: "mx-auto w-full max-w-7xl flex-1 px-4 pb-16 pt-7 sm:px-6 lg:px-8",
				children: [
					/* @__PURE__ */ jsx("p", {
						className: "sr-only",
						role: "status",
						"aria-live": "polite",
						children: announcement
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
						children: [/* @__PURE__ */ jsxs("div", { children: [
							/* @__PURE__ */ jsx("p", {
								className: "text-[10px] font-semibold uppercase tracking-[0.22em] text-mint-400",
								children: "Estimate, not proof"
							}),
							/* @__PURE__ */ jsx("h1", {
								className: "mt-2 max-w-2xl text-2xl font-semibold tracking-tight text-mist-100 sm:text-[1.75rem] sm:leading-tight",
								children: "Is this image AI-generated?"
							}),
							/* @__PURE__ */ jsx("p", {
								className: "mt-2 max-w-2xl text-sm leading-relaxed text-mist-400",
								children: "Upload a photo, illustration, screenshot, or meme. Verity asks a vision model to weigh visible evidence alongside the file's own metadata, then reports an estimated likelihood."
							})
						] }), /* @__PURE__ */ jsxs("div", {
							className: "flex shrink-0 items-center gap-2.5 rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2",
							children: [/* @__PURE__ */ jsx(AlertIcon, { className: "h-4 w-4 text-[#ffc774]" }), /* @__PURE__ */ jsx("p", {
								className: "max-w-[250px] text-[11px] leading-relaxed text-mist-400",
								children: "No detector is scientifically validated. AI images and edited real photos can be misclassified."
							})]
						})]
					}),
					/* @__PURE__ */ jsx(ConfigBanner, {
						configState,
						onRefresh: refreshConfig
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "grid gap-5 lg:grid-cols-2 lg:items-start",
						children: [/* @__PURE__ */ jsx("section", {
							"aria-label": "Upload and preview",
							className: "min-w-0",
							children: /* @__PURE__ */ jsx(UploadPanel, {
								selected,
								phase,
								canAnalyze,
								configBlocker,
								onFile: (file) => void selectFile(file),
								onAnalyze: () => void analyze(),
								onReset: reset
							})
						}), /* @__PURE__ */ jsx("section", {
							"aria-label": "Analysis and results",
							className: "min-w-0",
							children: /* @__PURE__ */ jsx(AnalysisPanel, {
								phase,
								selected,
								result,
								error,
								configState,
								canAnalyze,
								headingRef,
								onAnalyze: () => void analyze(),
								onReset: reset
							})
						})]
					}),
					/* @__PURE__ */ jsxs("section", {
						id: "method",
						className: "mt-12 scroll-mt-8 border-t border-white/[0.06] pt-8",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "flex flex-wrap items-end justify-between gap-2",
								children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("p", {
									className: "text-[10px] font-semibold uppercase tracking-[0.22em] text-mint-400",
									children: "Method & limits"
								}), /* @__PURE__ */ jsx("h2", {
									className: "mt-1.5 text-lg font-semibold tracking-tight text-mist-100",
									children: "How the estimate is produced"
								})] }), limits && rateLimitMinutes ? /* @__PURE__ */ jsxs("p", {
									className: "text-[11px] text-mist-600",
									children: [
										"Up to ",
										limits.rate_limit_max,
										" analyses per ",
										rateLimitMinutes,
										" minutes per client"
									]
								}) : null]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "mt-4 grid gap-3 md:grid-cols-3",
								children: [
									/* @__PURE__ */ jsx(MethodCard, {
										icon: CameraIcon,
										title: "Evidence the model can see",
										body: "The prepared image is inspected for faces, eyes, teeth, ears, hair, hands, accessories, clothing patterns, small text, logos, boundaries, shadows, and reflections. Low detail on hands or text is not treated as proof either way."
									}),
									/* @__PURE__ */ jsx(MethodCard, {
										icon: FingerprintIcon,
										title: "Metadata is separate",
										body: "The original bytes are parsed before any resize for camera EXIF, editing-software tags, supported generator markers, and C2PA markers. Explicit AI metadata sets a 95% minimum in server code, but metadata can be forged. Missing metadata is weak evidence, and camera EXIF never forces a low score."
									}),
									/* @__PURE__ */ jsx(MethodCard, {
										icon: ShieldIcon,
										title: "Verdicts are computed in code",
										body: "The model returns a probability, confidence, explanation, and evidence lists. Fixed bands in app code turn that probability into the verdict label. The percentage is an estimated likelihood from one model — not a measured probability, watermark check, or proof of origin."
									})
								]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "mt-3 grid gap-3 md:grid-cols-2",
								children: [/* @__PURE__ */ jsxs("div", {
									className: "rounded-xl border border-white/[0.07] bg-white/[0.015] p-4",
									children: [/* @__PURE__ */ jsx("h3", {
										className: "text-sm font-semibold text-mist-100",
										children: "Privacy behavior"
									}), /* @__PURE__ */ jsx("p", {
										className: "mt-1.5 text-xs leading-relaxed text-mist-400",
										children: "Images and a curated metadata summary are sent to the configured AI provider for analysis. Verity does not persist uploads and does not log image bytes, base64 payloads, or sensitive metadata. GPS coordinates are never forwarded to the model. API keys exist only in server-side environment variables."
									})]
								}), /* @__PURE__ */ jsxs("div", {
									className: "rounded-xl border border-[#ff6b6b]/20 bg-[#ff6b6b]/[0.03] p-4",
									children: [/* @__PURE__ */ jsxs("h3", {
										className: "flex items-center gap-1.5 text-sm font-semibold text-[#ffb4b4]",
										children: [/* @__PURE__ */ jsx(AlertIcon, { className: "h-4 w-4" }), " What this cannot tell you"]
									}), /* @__PURE__ */ jsx("p", {
										className: "mt-1.5 text-xs leading-relaxed text-mist-400",
										children: "It cannot reliably separate a heavily edited real photograph from a generated one, read invisible watermarks, verify C2PA signatures, or prove who made an image. Non-photographic content such as illustrations and screenshots is not automatically AI-generated."
									})]
								})]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ jsx("footer", {
				className: "border-t border-white/[0.06]",
				children: /* @__PURE__ */ jsxs("div", {
					className: "mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-5 text-[11px] leading-relaxed text-mist-600 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8",
					children: [/* @__PURE__ */ jsx("p", { children: "Verity · AI-image estimation for investigative use, not evidence." }), /* @__PURE__ */ jsx("p", {
						className: "max-w-xl sm:text-right",
						children: "Images and curated metadata go to your configured provider under that provider's terms. Rates and costs depend on the provider and model."
					})]
				})
			})
		]
	});
}
function MethodCard({ icon: Icon, title, body }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "rounded-xl border border-white/[0.07] bg-white/[0.015] p-4",
		children: [
			/* @__PURE__ */ jsx(Icon, { className: "h-5 w-5 text-mint-400/80" }),
			/* @__PURE__ */ jsx("h3", {
				className: "mt-2.5 text-sm font-semibold text-mist-100",
				children: title
			}),
			/* @__PURE__ */ jsx("p", {
				className: "mt-1.5 text-xs leading-relaxed text-mist-400",
				children: body
			})
		]
	});
}
function imageFromClipboard(data) {
	if (!data) return null;
	for (const file of Array.from(data.files)) if (ACCEPTED_IMAGE_TYPES.includes(file.type) || /\.(jpe?g|png|webp|gif)$/i.test(file.name)) return file;
	for (const item of Array.from(data.items)) if (item.kind === "file" && item.type.startsWith("image/")) {
		const file = item.getAsFile();
		if (file) return file;
	}
	return null;
}
export { HomePage as component };
