import React from 'react';
import { COPY } from '../../config/copy';
import { TIER_THEME } from '../../config/defaults';
import { NormalizedTriviaItem } from '../../types/video';

interface NumberedListProps {
  items: NormalizedTriviaItem[];
  activeIndex?: number;
  revealedUpToIndex: number;
  commentCtaOnLast?: boolean;
}

export const NumberedList: React.FC<NumberedListProps> = ({
  items,
  activeIndex,
  revealedUpToIndex,
  commentCtaOnLast,
}) => {
  const useTwoColumns = items.length > 8;
  const compact = items.length > 12;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: useTwoColumns ? '1fr 1fr' : '1fr',
        gap: compact ? 10 : 14,
        width: '100%',
      }}
    >
      {items.map((item) => {
        const isActive = activeIndex === item.index;
        const isRevealed = !item.isLast && item.index <= revealedUpToIndex;
        const showCommentPill = item.isLast && commentCtaOnLast;
        const tierAccent = item.tier ? TIER_THEME[item.tier].accent : '#38BDF8';

        return (
          <div
            key={item.index}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: compact ? '10px 16px' : '14px 20px',
              borderRadius: 18,
              backgroundColor: isActive
                ? 'rgba(56, 189, 248, 0.22)'
                : isRevealed
                  ? 'rgba(16, 185, 129, 0.16)'
                  : showCommentPill
                    ? 'rgba(244, 63, 94, 0.22)'
                    : 'rgba(15, 23, 42, 0.62)',
              border: isActive
                ? `2.5px solid ${tierAccent}`
                : showCommentPill
                  ? '2.5px solid #FB7185'
                  : '1.5px solid rgba(255, 255, 255, 0.14)',
              boxShadow: isActive ? `0 0 20px ${tierAccent}55` : 'none',
            }}
          >
            <div
              style={{
                width: compact ? 36 : 44,
                height: compact ? 36 : 44,
                borderRadius: 12,
                backgroundColor: isActive
                  ? tierAccent
                  : isRevealed
                    ? '#10B981'
                    : showCommentPill
                      ? '#F43F5E'
                      : 'rgba(255, 255, 255, 0.12)',
                color: isActive || isRevealed || showCommentPill ? '#0F172A' : '#F8FAFC',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
                fontSize: compact ? 20 : 24,
                fontWeight: 900,
                flexShrink: 0,
              }}
            >
              {item.index}
            </div>

            <div
              style={{
                fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
                fontSize: compact ? 22 : 27,
                fontWeight: isRevealed || showCommentPill ? 800 : 600,
                color: showCommentPill
                  ? '#FDA4AF'
                  : isRevealed
                    ? '#ECFDF5'
                    : 'rgba(226, 232, 240, 0.45)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                flex: 1,
              }}
            >
              {showCommentPill
                ? COPY.overlay.commentSlotLabel
                : isRevealed
                  ? item.answer
                  : COPY.overlay.hiddenSlotPlaceholder}
            </div>
          </div>
        );
      })}
    </div>
  );
};
