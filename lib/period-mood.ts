import type { Sky } from './astrology';
import { generalMood } from './personal-guide';

// Symbolic editorial scores from period sky geometry, never outcome probabilities.
export function periodMood(sky:Sky,sign:number|null=null){
 return generalMood(sky,sign);
}
