/* eslint-disable react/prop-types */
import { BADGE_STYLE_DEFAULTS } from "../../lib/badge-mappings.js";
import { isPngImageUrl } from "../../lib/badge-utils.js";
import { styles } from "./styles.js";

export function BadgePreview({
  label,
  templateType,
  bgColor,
  textColor,
  shape,
  size,
  textCase,
  border,
  shadow,
  fontFamily,
  fontWeight,
  imageUrl,
  imageFit,
  badgeWidth,
  badgeHeight,
  textX,
  textY,
  textAlign,
  textShadow,
  rotation,
  opacity,
}) {
  const resolvedTemplate = templateType || BADGE_STYLE_DEFAULTS.templateType;
  const resolvedShape = shape || BADGE_STYLE_DEFAULTS.shape;
  const resolvedSize = size || BADGE_STYLE_DEFAULTS.size;
  const resolvedTextCase = textCase || BADGE_STYLE_DEFAULTS.textCase;
  const resolvedBorder = border || BADGE_STYLE_DEFAULTS.border;
  const resolvedShadow = shadow || BADGE_STYLE_DEFAULTS.shadow;
  const resolvedWidth = Number(badgeWidth || BADGE_STYLE_DEFAULTS.badgeWidth);
  const resolvedHeight = Number(
    badgeHeight || BADGE_STYLE_DEFAULTS.badgeHeight,
  );
  const resolvedTextX = Number(textX ?? BADGE_STYLE_DEFAULTS.textX);
  const resolvedTextY = Number(textY ?? BADGE_STYLE_DEFAULTS.textY);
  const hasImage = Boolean(imageUrl);
  const hasTransparentImage = hasImage && isPngImageUrl(imageUrl);
  const shouldPositionText = resolvedTemplate !== "text" || hasImage;
  const transform = `rotate(${Number(rotation || 0)}deg)`;

  return (
    <span
      data-template={resolvedTemplate}
      style={{
        ...styles.badgePreviewSize[resolvedSize],
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
        width: resolvedWidth,
        minWidth: resolvedWidth,
        height: resolvedHeight,
        maxWidth: "100%",
        borderRadius: styles.badgePreviewShape[resolvedShape],
        background: hasTransparentImage ? "transparent" : bgColor,
        backgroundImage: hasImage
          ? `url("${imageUrl}")`
          : styles.templateBackground[resolvedTemplate],
        backgroundSize: hasImage
          ? styles.imageFit[imageFit || BADGE_STYLE_DEFAULTS.imageFit]
          : "cover",
        backgroundPosition: "center",
        color: textColor,
        fontFamily:
          styles.fontFamily[fontFamily || BADGE_STYLE_DEFAULTS.fontFamily],
        fontWeight:
          styles.fontWeight[fontWeight || BADGE_STYLE_DEFAULTS.fontWeight],
        lineHeight: "16px",
        textTransform: styles.badgePreviewTextCase[resolvedTextCase],
        border: styles.badgePreviewBorder[resolvedBorder],
        boxShadow: styles.badgePreviewShadow[resolvedShadow],
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
        opacity: Number(opacity || BADGE_STYLE_DEFAULTS.opacity) / 100,
        transform,
        clipPath: styles.templateClipPath[resolvedTemplate],
      }}
    >
      <span
        style={{
          position: shouldPositionText ? "absolute" : "static",
          left: shouldPositionText ? `${resolvedTextX}%` : undefined,
          top: shouldPositionText ? `${resolvedTextY}%` : undefined,
          transform: shouldPositionText ? "translate(-50%, -50%)" : undefined,
          width: shouldPositionText ? "86%" : undefined,
          textAlign: textAlign || BADGE_STYLE_DEFAULTS.textAlign,
          textShadow:
            styles.textShadow[textShadow || BADGE_STYLE_DEFAULTS.textShadow],
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {label || "Badge"}
      </span>
    </span>
  );
}
