import {loadFont as loadMontserrat} from '@remotion/google-fonts/Montserrat';
import {loadFont as loadCaveat} from '@remotion/google-fonts/Caveat';
import {loadFont as loadAtma} from '@remotion/google-fonts/Atma';
import {loadFont as loadBengali} from '@remotion/google-fonts/NotoSansBengali';

export const FONT_DISPLAY = loadMontserrat('normal', {weights: ['600', '700', '800', '900'], subsets: ['latin']}).fontFamily;
export const FONT_HAND = loadCaveat('normal', {weights: ['500', '700'], subsets: ['latin']}).fontFamily;
export const FONT_BN = loadBengali('normal', {weights: ['500', '700'], subsets: ['bengali', 'latin']}).fontFamily;
/** handwriting that HAS Bangla glyphs (Caveat is latin-only: Bangla notebook inserts fell back to a system font, audit v4 B6) */
export const FONT_HAND_BN = loadAtma('normal', {weights: ['500', '700'], subsets: ['bengali', 'latin']}).fontFamily;
