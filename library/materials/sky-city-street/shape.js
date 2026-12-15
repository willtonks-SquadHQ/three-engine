// City street: a Poly Haven HDRI (CC0) at 1k lighting and backing four sphere finishes.
// Note: it overrides the viewer's studio environment while shown (sky-sample.js restores it).
import url from 'asset:hdri/city-street/urban_street_01_1k.hdr';
import { skySample } from '../sky-sample.js';

export default function build(ctx) {
  return skySample(ctx, url);
}
