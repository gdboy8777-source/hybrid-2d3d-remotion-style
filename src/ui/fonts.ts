import {loadFont as loadMont} from '@remotion/google-fonts/Montserrat';
import {loadFont as loadCaveat} from '@remotion/google-fonts/Caveat';
import {loadFont as loadBn} from '@remotion/google-fonts/NotoSansBengali';

export const MONT = loadMont('normal', {weights: ['600', '800', '900'], subsets: ['latin']}).fontFamily;
export const HAND = loadCaveat('normal', {weights: ['600'], subsets: ['latin']}).fontFamily;
export const BN = loadBn('normal', {weights: ['500', '700'], subsets: ['bengali', 'latin']}).fontFamily;
