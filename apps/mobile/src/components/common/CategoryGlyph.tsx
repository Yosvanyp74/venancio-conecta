import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/theme';
import { getCategoryGlyph } from '@/utils/categoryGlyphs';

interface CategoryGlyphProps {
  icon?: string | null;
  slug?: string | null;
  size?: number;
}

export default function CategoryGlyph({ icon, slug, size = 28 }: CategoryGlyphProps) {
  return <Ionicons name={getCategoryGlyph(icon, slug)} size={size} color={colors.primary} />;
}
