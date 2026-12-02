import type {ProSettings} from './lyric-pro-data';
import {partClipsFootage} from './song-video';
/** Retain inactive assets in the project, but never fetch/decode them for preview or export.
 *  Order: one background video, then Song Video part scenes (marked parts:true), then a photo story. */
export function activeAdMedia(pro?:ProSettings):{footage?:ProSettings["backgroundVideo"];photos:NonNullable<ProSettings["adPhotoStory"]>["photos"];parts?:true}{
 if(!pro||pro.useTemplateBackground)return{footage:undefined,photos:[]};
 if(pro.backgroundVideo)return{footage:pro.backgroundVideo,photos:[]};
 const parts=partClipsFootage(pro);
 if(parts)return{footage:parts,photos:[],parts:true};
 return{footage:undefined,photos:pro.adPhotoStory?.photos??[]};
}
