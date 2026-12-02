import type {ProSettings} from './lyric-pro-data';
import {partClipsFootage} from './song-video';
/** Retain inactive assets in the project, but never fetch/decode them for preview or export.
 *  Order: one background video, then Song Video part scenes, then a photo story. */
export function activeAdMedia(pro?:ProSettings){
 if(!pro||pro.useTemplateBackground)return{footage:undefined,photos:[],parts:false};
 if(pro.backgroundVideo)return{footage:pro.backgroundVideo,photos:[],parts:false};
 const parts=partClipsFootage(pro);
 if(parts)return{footage:parts,photos:[],parts:true};
 return{footage:undefined,photos:pro.adPhotoStory?.photos??[],parts:false};
}
