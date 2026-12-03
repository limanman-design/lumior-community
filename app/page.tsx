'use client';
import { DailyHome, type DailyCardEditor } from './daily-home';
import { downloadCardAttachment } from './card-download';
import { removableDailyExamples } from './daily-preview';
import { touchDailyCaptures, positionDailyCapture, positionDailyCaptures, organizeDailyCapture, dismissDailyClue, markDailyCapture } from './daily-model';
import { cancelConnectionGesture, finishCanvasGesture, type CapturedCanvasGesture } from './canvas-gesture';
import { boardNoteChangePreview, resolveBoardNoteChange } from './board-note-ai-change';

import type { AiLayoutSnapshot } from './ai-board-layout';
import { CardAiChangeBubble, type CardAiChange } from './card-ai-change';
import { useI18n } from './i18n';
import { translate as t, translateSystemMessage } from './i18n-core';
import { useAiCanvasFeedback } from './use-ai-canvas-feedback';
import {useState,useRef,useEffect,useCallback,useMemo,useLayoutEffect,memo,type ComponentProps,type CSSProperties,type PointerEvent as RPointer,type DragEvent as RDrag,type ReactNode} from 'react';
import {flushSync,createPortal} from 'react-dom';
import {SidebarProvider,useSidebar} from '@/components/ui/sidebar';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {DropdownMenu,DropdownMenuTrigger,DropdownMenuContent,DropdownMenuItem,DropdownMenuSeparator} from '@/components/ui/dropdown-menu';
import {Tooltip,TooltipTrigger,TooltipContent,TooltipProvider} from '@/components/ui/tooltip';
import {toWorld,zoomAt,clamp,connect,removeCards,type Board,type Card,type Point,type View} from './canvas-model';
import {canvasGridStyle} from './canvas-grid';
import {AiGeneratingCard,type PendingAiCard} from './ai-generating-card';
import {placeGeneratingCard,generatingCardView} from './ai-generating-layout';
import type {AiBoardGeneration} from '../lib/ai-board-generation';
import {applyAiBoardActions} from './ai-board-actions';
import {createAiOperationRecord,retainAiOperations,undoAiOperation,aiOperationStatus,type AiOperationDetails} from './ai-operation-history';
import type {AiBoardActions,AiBoardContext} from '../lib/ai-board-tools';
import {CANVAS_ZOOM_BASE,CANVAS_ZOOM_MIN,CANVAS_ZOOM_MAX,CANVAS_ZOOM_STEP,canvasWheelZoom,canvasZoomPercent} from './canvas-zoom';
import {createCanvasViewQueue} from './canvas-view-queue';
import {createBoardTabViewState} from './board-tab-view-state';
import {TabReadingSessionProvider} from './tab-reading-session';
import {createCanvasCardReferenceCache} from './canvas-card-references';
import {patchCanvasCard} from './canvas-card-update';
import {connectionGeometry,updateConnectionLabel} from './connection-label-model';
import {ConnectionLabel} from './connection-label';
import {canvasPointerAction,panView,isFlashlightClick,nextFlashlightLevel,type FlashlightLevel} from './canvas-input';
import {noteClickIntent,isNoteEditorControl} from './note-card-input';
import {measureNoteContentHeight} from './note-content-height';
import {clampNoteContentHeight,defaultNoteFitLimits,type NoteFitLimits} from './note-size-preferences';
import {useNoteSizePreferences} from './use-note-size-preferences';
import {NotePixelReveal} from './note-pixel-reveal';
import {useNoteMotion} from './use-note-motion';
import {useNoteOverflow} from './use-note-overflow';
import {DeferredCardContent} from './deferred-card-content';
import {usePdfBibliography} from './use-pdf-bibliography';
import {automaticBibliographyPatch,rebaseBibliographyMetadata} from './bibliography-model';
import './note-size.css';
import './lumior.css';
import {cardName} from './card-name';
import {PdfExcerptQuote} from './pdf-excerpt-card';
import {updatePdfExcerptNote} from './pdf-notes';
import {ImageCardContent,ImageLightbox,ImageSidePanel} from './image-card';
import {CanvasFlashlight} from './canvas-flashlight';
import {MaterialIcon} from './material-icon';
import {PdfAnnotationsProvider,usePdfAnnotations,type PdfMark} from './pdf-annotations';
import './pdf-viewer.css';
import {pruneRecycledContents,recycleWorkspaceContents,restoreWorkspaceContent} from './workspace-file-recycle';
import {syncWorkspaceFiles,addWorkspaceContent,patchWorkspaceContent,markWorkspaceEntryOpened,setWorkspaceEntryPinned,moveWorkspaceEntry,contentEntryId,boardEntryId,type WorkspaceFiles} from './workspace-files';
import {prepareWorkspaceContentOpen} from './workspace-content-open';
import {recentContentDragType,readRecentContentDrag,prepareRecentContentCard} from './recent-content-drag';
import {useWorkspaceFileBrowser} from './use-workspace-file-browser';
import {WorkspaceContentReader} from './workspace-content-reader';
import {useWorkspaceContentMore} from './workspace-content-more';
import {workspaceContentSidebarId,workspaceReaderBoard,workspaceSidebarBoard,workspaceReaderPresentation} from './workspace-reader-panels';
import {RecycleBin} from './recycle-bin';
import {DataSettings} from './data-settings';
import {useWorkspaceNavigation} from './use-workspace-navigation';
import DatabasePage, {DatabaseEmpty} from './database-page';
import {DatabaseSidebar} from './database-sidebar';
import {createDatabaseCard,isDatabaseCard} from './canvas-database';
import {CanvasDatabaseCard} from './canvas-database-card';
import {CanvasDatabaseOverlay} from './canvas-database-overlay';
import {CanvasDatabasePicker} from './canvas-database-picker';
import {createDatabase,patchDatabaseRecord,duplicateDatabase as copyDatabase,type DatabaseFile,type WorkspaceDatabase} from './database-model';
import {WorkspaceSidebar} from './workspace-sidebar';
import {GlobalCardSearch} from './global-card-search';
import {BoardTabs} from './board-tabs';
import {useBoardTabs} from './use-board-tabs';
import {useWorkspaceHistory} from './use-workspace-history';
import './workspace-shell.css';
import {LocalWorkspaceRepository,readStoredFile,writeStoredFiles,type SaveStatus} from './local-repository';
import {WorkspaceLoading} from './workspace-loading';
import {dateLegacyBoard,dateAddedCards,type LumiorMemory} from './memory-atlas-data';
import {fileUrl,resolveWorkspace,fileReferencePrefix,fileReferences} from './workspace-assets';
import {createWorkspaceDirectoryBackup,createStoredDocumentFileRemapper,type BackupDirectoryHandle,type PreparedDirectoryBackup} from './workspace-directory-backup';
import {registerStoredDocumentCards,flushStoredDocuments} from './stored-document';
import {readObsidianImportStage,writeObsidianImportPlan,writeObsidianImportCheckpoint,clearObsidianImportStage} from './local-repository';
import {createWorkspaceBackup,mergeRestoredWorkspace,remapBackupAttachments,type PreparedBackup} from './workspace-backup';
import {applyPortablePreferences,captureDesktopPortableBackup,readDesktopPortableBackup,remapPortableHistories} from './desktop-portable-backup';
import {importAiHistories,removeImportedAiHistories,settleAiHistoryWrites} from './ai-chat-store';
import {getDesktopBridge,useDesktopPlatform} from './desktop-bridge';
import {addDesktopQuickNote,prepareDesktopQuickNote} from './desktop-quick-note';
import {formatKeyboardShortcut,isComposingShortcut,canvasToolShortcut} from './keyboard-shortcuts';
import {DesktopUpdateNotice} from './desktop-updates';
import {nextUntitled,recycleBoard,pruneDeletedBoards,preferYoutubeHike,setBoardPinned,createInitialWorkspace,type DeletedBoard,type WorkspaceSnapshot} from './workspace-store';
import {reconcileWorkspacePdfNotes} from './workspace-pdf-notes';
import {containedCards,sectionRect,moveSection,removeSection,resizeSection,type SectionResizeEdge} from './canvas-sections';
import {selectionBounds,alignSelectedCards,gridSelectedCards,duplicateSelectedCards} from './canvas-selection';
import {CanvasSelectionToolbar,type SelectionArrangement} from './canvas-selection-toolbar';
import {CanvasCardToolbar,useCanvasToolbarLayout,useCanvasToolbarMotion} from './canvas-card-toolbar';
import './canvas-top-toolbar.css';
import './canvas-sections.css';
import './canvas-selection.css';
import {SectionTitle} from './section-title';
import {SectionHelp,SectionIcon} from './section-help';
import {BoardHeading} from './board-heading';
import {libraryDragType,libraryInstance,reconcileShared,cardIdentity} from './shared-cards';
import {AiPanel} from './ai-panel';
import {remapThesisValue,copyBoardThesis,reconcileThesisEdits,thesisArtifactForCard,thesisCardLabel} from './thesis-board';
import './thesis-board.css';
import {CardSideDrawer} from './card-side-drawer';
import {InformationSidebar} from './information-sidebar';
import {addInformationSidebarCard,removeInformationSidebarCard,informationSidebarKey,informationSidebarStorageKey,readInformationSidebarReferences,resolveInformationSidebarEntries,type InformationSidebarReference} from './information-sidebar-model';
import {CanvasSidebarTools} from './canvas-sidebar-tools';
import {aiAnswerDragType,parseAiAnswerDrag} from './ai-answer-drag';
import {PdfPanelResize} from './pdf-panel-resize';
import {usePdfPrewarmIntent} from './pdf-prewarm';
import {ResearchSource} from './research-source';
import {CanvasVideo,ExpandedVideo,VideoSidePanel,VideoIcon} from './video-player';
import {canReplaceVideoCaptions} from './video-caption-import';
import type {Citation} from './research-demo';
type SidePanel = { type:'information';besideAi:boolean } | { type:'citation';card:Card;citation:Citation;besideAi:boolean };
const sidebarLibraryPanel = { besideAi: false };
import {Upload,Plus,Link2,Table2,Image as ImageIcon} from 'lucide-react';
import {CardLibrary,emptyLibraryCard} from './card-library';
import {CardReferenceMenu} from './card-reference-menu';
import {realignDemoBoard} from './demo-layout';
import {resizeNoteEdge,resizeImageCorner,normalizeVideoBoard,defaultVideoWidth,videoCardHeight,type ResizeEdge,type ImageResizeCorner} from './card-sizing';
import type {ImportedCard} from './file-import';
import {clipboardImages} from './image-input';
import {copyCanvasImage,copyableCanvasImage} from './canvas-image-clipboard';
import {appendImportedCard as appendMediaCard,appendImportedMediaBatch,mediaFileAccept,type MediaCreationKind} from './media-card-creation';
import {contentLinkId,openContentLinkEvent} from './content-links';
import {parseNoteSource,openNoteSourceEvent} from './note-source';
import {NoteSourceProvider} from './note-source-context';
import {importLocalFileBatch,type LocalImportProgress} from './local-file-import';
import {importXiaohongshuPaste} from './xiaohongshu-paste';
import {parseVideoUrl,isBilibiliShortUrl,resolveVideoUrl} from './video-url';
import './media-card-creation.css';
import dynamic from 'next/dynamic';
const MemoryAtlasPage=dynamic(()=>import('./memory-atlas-page'),{ssr:false});
const BlockEditor=dynamic(()=>import('./block-editor'),{ssr:false,loading:()=> <p className="editor-loading">{t("Opening note…", "正在打开笔记…")}</p>});
const PdfViewer=dynamic(()=>import('./pdf-viewer'),{ssr:false});
const ExpandedPdf=dynamic(()=>import('./expanded-pdf'),{ssr:false});
const ExpandedNote=dynamic(()=>import('./expanded-note'),{ssr:false});
const FileUpload=dynamic(()=>import('./file-upload'),{ssr:false});
const assets={logo:'design4-imgGroup3532362.png',pane:'icon3-imgIcons8OpenPane2.svg',search:'design3-imgVector.svg',library:'sidebar-library.svg',plus:'sidebar-plus.svg',sidebarSearch:'sidebar-search.svg',text:'canvas-toolbar/text.svg',board:'icon0-imgIcons8Frame11.svg',gallery:'icon1-imgIcons8Gallery1.svg',note:'icon2-imgIcons8Note11.svg',more:'icon8-imgIcons8More2.svg',ai:'icon6-imgGroup3532375.svg',picture:'design3-imgIcons8PictureInPicture1.svg',settings:'canvas-toolbar/settings.svg',upload:'canvas-toolbar/upload.svg',chat:'toolbar-imgIcons8Ai1.svg',expand:'toolbar-imgIcons8Expand1.svg',pin:'toolbar-imgIcons8ClosePane2.svg',compress:'toolbar-imgIcons8Compress2.svg',headerLibrary:'board-chrome/library.svg',headerMore:'board-chrome/more.svg',toolPlus:'board-chrome/tool-plus.svg',toolSearch:'board-chrome/tool-search.svg'};
function Icon({name}:{name:keyof typeof assets}){return <img className="icon" alt="" draggable={false} src={'/assets/'+assets[name]}/>}
function Tip({label,children,side="right"}:{label:string;children:ReactNode;side?:"top"|"right"|"bottom"}){return <Tooltip><TooltipTrigger render={children as React.ReactElement}/><TooltipContent className="lumior-tooltip" side={side} sideOffset={10}>{label}</TooltipContent></Tooltip>}
const shortcutChinese:Record<string,string>={"Create a section":"创建分区", "Add text":"添加文本", "Resize a section":"调整分区大小", "Drag any section edge":"拖动分区四边", "Copy / cut image":"复制 / 剪切图片", "Paste an image": "粘贴图片", "View selected image": "查看选中图片", "Close expanded image": "关闭展开图片", "Create a note": "新建笔记", "Select multiple cards": "框选多张卡片", "Move a card": "移动卡片", "Edit a card": "编辑卡片", "Connect cards": "连接卡片", "Resize a card": "调整卡片尺寸", "Pan canvas": "平移画布", "Flashlight brightness": "手电筒亮度", "Exit flashlight": "退出手电筒", "Zoom": "缩放", "Fit all cards": "适应全部卡片", "Search": "搜索此画板", "Search all cards": "搜索所有卡片", "Duplicate selected card": "复制选中卡片", "Undo / Redo": "撤销 / 重做", "Delete selected card or line": "删除选中卡片或连线", "Toggle sidebar": "切换侧边栏", "Expand button / Enter": "展开按钮 / Enter", "Click backdrop / Esc": "点击背景 / Esc", "Double-click / N": "双击 / N", "Drag on empty canvas": "在空白画布上拖动", "Drag card before editing": "编辑前拖动卡片", "Click title or text": "点击标题或正文", "Drag edge handle": "拖动边缘连接点", "Drag bottom-right corner": "拖动右下角", "Right drag / Space + drag / Middle mouse": "右键拖动 / 空格+拖动 / 鼠标中键", "Left click · 3 levels": "左键点击 · 三档", "Right click / Esc": "右键点击 / Esc", "Pinch / ⌘ + wheel / + −": "双指捏合 / ⌘+滚轮 / + −"};
const editableTarget=(el:EventTarget|null)=>el instanceof HTMLElement&&!!el.closest('input,textarea,[contenteditable=true]');
const clone=<T,>(x:T):T=>structuredClone(x);
function notePointerIntent(e:RPointer,zoom:number){
 const target=e.target as HTMLElement;const scroll=target.closest('article')?.querySelector<HTMLElement>('.card-scroll');
 // Leave the native scrollbar available while a long note is being edited.
 if(scroll?.closest('.editing')&&scroll.scrollHeight>scroll.clientHeight){const bounds=scroll.getBoundingClientRect();const gutter=(scroll.offsetWidth-scroll.clientWidth)*zoom;if(e.clientX>=bounds.right-gutter&&e.clientX<bounds.right&&e.clientY>=bounds.top&&e.clientY<bounds.bottom)return 'edit';}
 return noteClickIntent({x:e.clientX,y:e.clientY},scroll?.getBoundingClientRect()??null,scroll?parseFloat(getComputedStyle(scroll).paddingRight)*zoom:0,!!target.closest('.inline-card-title,.bn-editor'));
}
type Gesture=CapturedCanvasGesture&{moved?:boolean;noteClick?:'edit'|'select';flashlight?:{canCycle:boolean;dragged:boolean};resizeEdge?:ResizeEdge;resizeHeight?:number;resizeCorner?:ImageResizeCorner;imageAspect?:number;type:'pan'|'move'|'resize'|'connect'|'select'|'section'|'section-move'|'section-resize';sectionId?:string;ids?:string[];start:Point;view:View;before:Board;card?:Card;point?:Point;pointer:number;target?:EventTarget|null};
export function CardView({card,imageNoteFocusRequest=0,aiChange,onResolveAiChange,thesisLabel,thesisImportant=false,thesisNeedsReview=false,databases=[],zoom,selected,editing,newNote=false,multipleSelection=false,toolbarHost=null,toolbarCompact=false,onRevealComplete,onLeave,onSelect,onGesture,onEdit,onChange,onAction,onMeasure,linking,readOnly=false,originLabel,previewContent,referenceLocations=[],currentBoardId,onReference,videoSuspended=false,noteFitLimits=defaultNoteFitLimits}: {imageNoteFocusRequest?:number;aiChange?:CardAiChange;onResolveAiChange?:(accept:boolean)=>Promise<void>;thesisLabel?:string;thesisImportant?:boolean;thesisNeedsReview?:boolean;databases?:WorkspaceDatabase[];newNote?:boolean;multipleSelection?:boolean;toolbarHost?:HTMLElement|null;toolbarCompact?:boolean;onRevealComplete?:()=>void;onLeave?:()=>void;noteFitLimits?:NoteFitLimits;videoSuspended?:boolean;referenceLocations?:{id:string;title:string;cardId:string}[];currentBoardId?:string;onReference?:(boardId:string,cardId:string)=>void;readOnly?:boolean;originLabel?:string;previewContent?:ReactNode;card:Card;zoom?:number;selected:boolean;editing:boolean;onSelect:()=>void;onGesture:(e:RPointer,type:Gesture['type'])=>void;onEdit:(v:boolean)=>void;onChange:(c:Partial<Card>)=>void;onAction:(action:string)=>void;onMeasure:(id:string,h:number)=>void;linking:boolean}){
 useI18n();
 const liveDatabaseTitle=card.kind==='database'?databases.find(database=>database.id===card.databaseRef?.databaseId)?.title:undefined;
 if(liveDatabaseTitle!==undefined&&liveDatabaseTitle!==card.title)card={...card,title:liveDatabaseTitle};
 const annotationStore=usePdfAnnotations();const excerpt=card.pdfExcerpt;const excerptMark=excerpt&&!excerpt.independent?annotationStore.marks[excerpt.pdf.url]?.find(m=>m.id===excerpt.mark.id):undefined;
 const ref=useRef<HTMLElement>(null);const [imageNoteRequest,setImageNoteRequest]=useState(0);
 useNoteOverflow(ref,card.kind==='note'&&!excerpt&&!previewContent&&!editing);
 const fitNoteContent=()=>{if(!ref.current)return;const measured=measureNoteContentHeight(ref.current);if(measured===null)return;const height=clampNoteContentHeight(measured,noteFitLimits);if(height!==card.height)onChange({height});};
 useEffect(()=>{const title=ref.current?.querySelector<HTMLTextAreaElement>("textarea.card-title-wrap");if(title){if(CSS.supports("field-sizing","content")){title.style.removeProperty("height");return;}title.style.height="0px";title.style.height=`${title.scrollHeight}px`;}},[card.title,card.width]);
 useEffect(()=>{if(editing&&!ref.current?.contains(document.activeElement))ref.current?.querySelector<HTMLInputElement>(".inline-card-title")?.focus();},[editing]);
 useEffect(()=>{const el=ref.current;if(!el)return;const ro=new ResizeObserver(()=>onMeasure(card.id,el.offsetHeight));ro.observe(el);return ()=>ro.disconnect();},[card.id,onMeasure]);
 return <article ref={ref} data-card-id={card.id} data-card-kind={card.kind} aria-label={cardName(card)} tabIndex={0} className={`note ${thesisImportant?'thesis-important':''} ${thesisNeedsReview?'thesis-needs-review':''} ${card.kind==='note'&&card.height!==undefined?'note-content-sized':''} ${card.kind==='text'?'text-card':''} ${card.kind==='image'&&!excerpt?'image-card':''} ${excerpt?'pdf-excerpt-card':''} ${card.kind==='pdf'?'pdf-card':''} ${card.kind==='video'?'video-card':''} ${card.kind==='database'?'database-card':''} ${selected?'selected':''} ${editing?'editing':''} ${linking?'link-target':''} ${readOnly?'explore-readonly':''} ${previewContent?'explore-system-card':''}`} style={{left:card.x,top:card.y,width:card.width,height:card.height??(card.kind==='text'?100:card.image?524:undefined),zIndex:selected?5:2,...(zoom===undefined?{}:{'--canvas-zoom':zoom,'--inverse-zoom':1/zoom})} as CSSProperties} onBlurCapture={e=>{if(card.kind==='note'&&!readOnly&&!(e.relatedTarget instanceof Node&&e.currentTarget.contains(e.relatedTarget)))onLeave?.();}} onPointerDownCapture={e=>{if(!e.currentTarget.contains(e.target as Node))return;if(e.button!==0&&e.button!==1)return;const target=e.target as HTMLElement;if(target.closest('.video-media')){onSelect();return;}if(isNoteEditorControl(target)||target.closest('.card-ai-change-anchor,.card-toolbar,.connector,.resize-handle,.resize-edge,[role=menuitem],[data-slot=dropdown-menu-content],button,summary,.image-note'))return;onSelect();if(!editing||e.button===1||!target.closest('.card-scroll')||(card.kind==='note'||!!card.pdfExcerpt)&&notePointerIntent(e,zoom??(parseFloat(getComputedStyle(e.currentTarget).getPropertyValue('--canvas-zoom'))||CANVAS_ZOOM_BASE))==='select')onGesture(e,'move');}} onPointerDown={e=>{if(isNoteEditorControl(e.target as Element))e.stopPropagation();}}>


 {!readOnly&&card.kind==='note'&&aiChange&&onResolveAiChange&&<CardAiChangeBubble key={aiChange.identity} change={aiChange} onResolve={onResolveAiChange}/>}
 {newNote&&card.kind==='note'&&<NotePixelReveal onComplete={onRevealComplete}/>}
 {!readOnly&&card.kind!=='text'&&referenceLocations.length>1&&<CardReferenceMenu locations={referenceLocations} currentBoardId={currentBoardId} onChoose={onReference}/>}
 
 {card.kind!=='text'&&<span className="type-label" title={cardName(card)}>{card.kind==='database'?<Table2 size={12}/>:card.kind==='video'?<VideoIcon name="video-type"/>:card.kind==='image'&&!excerpt?<span className="image-type-icon"/>:excerpt||card.kind==='pdf'?<img src="/assets/pdf-ui/pdf.svg" width="12" height="12" alt=""/>:<Icon name="note"/>}{originLabel&&<small className="card-ai-origin">{originLabel}</small>}<span>{cardName(card)}</span>{thesisLabel&&<small className="thesis-card-badge">{thesisLabel}</small>}</span>}
 {card.kind==='text'&&thesisLabel&&<small className="thesis-card-badge">{thesisLabel}</small>}
 {!readOnly&&selected&&!multipleSelection&&toolbarHost&&createPortal(<CanvasCardToolbar card={card} compact={toolbarCompact} onAction={onAction} onFitContent={fitNoteContent} onImageNote={()=>setImageNoteRequest(value=>value+1)}/>,toolbarHost,card.id)}
 {card.kind==='database'?<CanvasDatabaseCard card={card} databases={databases} onOpen={()=>onAction('read')}/>:previewContent?<div className="explore-suggestion-content">{previewContent}</div>:card.kind==='text'?<div className="card-scroll canvas-text-body"><textarea className="inline-card-title canvas-text-input" aria-label={t("Canvas text", "画布文本")} placeholder={t("Type here…", "输入文字…")} readOnly={!editing} value={card.body} onBlur={e=>{const input=e.currentTarget;input.setSelectionRange(input.selectionEnd,input.selectionEnd);const selection=input.ownerDocument.getSelection();if(selection?.anchorNode&&input.parentElement?.contains(selection.anchorNode))selection.removeAllRanges();}} onChange={e=>onChange({body:e.target.value,title:e.target.value.slice(0,60)||'Text'})}/></div>:excerpt?<div className="card-scroll" onFocus={()=>{if(!readOnly)onEdit(true);}} onPointerDownCapture={()=>{if(!readOnly&&!editing)flushSync(()=>onEdit(true));}}><PdfExcerptQuote card={card} mark={excerptMark}/><div className="card-block-inline"><DeferredCardContent key={card.id} surface="canvas" geometryKey={card} fixedHeight={card.height!==undefined} eager={editing||selected||newNote}>{()=><BlockEditor key={card.id} card={card} editable={!readOnly&&editing} onActivate={()=>{if(!readOnly)flushSync(()=>onEdit(true));}} onChange={onChange}/>}</DeferredCardContent></div></div>:card.kind==='image'?<ImageCardContent card={card} onChange={onChange} readOnly={readOnly} editRequest={imageNoteRequest+imageNoteFocusRequest} resizeEnabled={selected&&!multipleSelection} onResize={e=>{if(e.button!==0)return;const image=e.currentTarget.parentElement?.querySelector("img");if(!image?.naturalWidth||!image.naturalHeight)return;e.stopPropagation();onSelect();onGesture(e,"resize");}}/>:card.kind==='video'?<CanvasVideo card={card} suspended={videoSuspended} onSelect={onSelect}/>:card.kind==='pdf'?<div className="pdf-card-content" onDoubleClick={event=>{event.stopPropagation();if(!readOnly)onAction('read');}}><div className="pdf-cover" role="button" tabIndex={readOnly?-1:0} aria-label={t("Preview PDF", "预览 PDF")} title={t("Double-click to preview PDF", "双击预览 PDF")} onKeyDown={event=>{if(!readOnly&&(event.key==='Enter'||event.key===' ')){event.preventDefault();event.stopPropagation();onAction('read');}}}>{card.pdf?.thumbnail?<img draggable={false} src={card.pdf.thumbnail} alt={t("First page of {title}","{title} 的首页",{title:card.title})}/>:<span className="pdf-cover-empty">{t("PDF preview unavailable", "PDF 预览不可用")}</span>}</div></div>:<div className="card-scroll" onFocus={()=>{if(!readOnly)onEdit(true);}} onPointerDownCapture={()=>{if(!readOnly&&!editing)flushSync(()=>onEdit(true));}}>
 <textarea rows={1} readOnly={readOnly} tabIndex={readOnly?-1:undefined} className="inline-card-title card-title-wrap" aria-label={t("Card title", "卡片标题")} value={card.title==='Untitled'?'':card.title} placeholder={t("Untitled", "未命名")} onChange={e=>onChange({title:e.target.value||'Untitled'})}/>
 <div className="card-block-inline"><DeferredCardContent key={card.id} surface="canvas" geometryKey={card} fixedHeight={card.height!==undefined} eager={editing||selected||newNote}>{()=><BlockEditor key={card.id} card={card} editable={!readOnly&&editing} onActivate={()=>{if(!readOnly)flushSync(()=>onEdit(true));}} onChange={onChange}/>}</DeferredCardContent></div>
 </div>}

 {(['left','right'] as const).map(side=><button key={side} className={`connector ${side}`} aria-label={t("Connect {title} from the {side}","从{side}连接 {title}",{title:card.title,side:side==='left'?t("left","左侧"):t("right","右侧")})} onPointerDown={e=>{e.stopPropagation();onGesture(e,'connect');}} onClick={e=>{e.stopPropagation();if(e.detail===0)onAction('connect');}}><span/></button>)}{!readOnly&&(card.kind==='note'||card.kind==='database'||card.kind==='text')&&(['left','right','top','bottom'] as const).map(edge=><button key={edge} className={`resize-edge resize-edge-${edge}`} data-resize-edge={edge} tabIndex={selected?0:-1} aria-label={t("Resize {title} from the {edge}","从{edge}调整 {title} 尺寸",{title:card.title,edge:edge==='left'?t("left","左侧"):edge==='right'?t("right","右侧"):edge==='top'?t("top","顶部"):t("bottom","底部")})} onPointerDown={e=>{if(e.button!==0)return;e.stopPropagation();onSelect();onGesture(e,'resize');}} onKeyDown={e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();e.stopPropagation();if((edge==='left'||edge==='right')?!['ArrowLeft','ArrowRight'].includes(e.key):!['ArrowUp','ArrowDown'].includes(e.key))return;const amount=e.shiftKey?20:4;onChange(resizeNoteEdge(card,edge,e.key==='ArrowRight'?amount:e.key==='ArrowLeft'?-amount:0,e.key==='ArrowDown'?amount:e.key==='ArrowUp'?-amount:0,ref.current?.offsetHeight||card.height||300));}}/>)}

 </article>;
}
const dailyCardNoop=()=>{};
function renderDailyCard(card:Card,selected:boolean,onMeasure:(id:string,height:number)=>void,editor:DailyCardEditor){
 return <CardView card={card} selected={selected} readOnly={!editor.editing} editing={editor.editing} imageNoteFocusRequest={editor.imageNoteRequest} linking={false} onSelect={dailyCardNoop} onGesture={dailyCardNoop} onEdit={editor.onEdit} onChange={editor.onChange} onAction={dailyCardNoop} onMeasure={onMeasure}/>;
}
const emptyCardReferences:{id:string;title:string;cardId:string}[]=[];
const MemoCardView=memo(CardView);
type CanvasCardProps=ComponentProps<typeof CardView>;
// Only this small shell follows workspace renders. Stable forwarding callbacks
// preserve fresh interaction state while the editor subtree skips view changes.
function CanvasCard(props:CanvasCardProps){
 const latest=useRef(props);
 useLayoutEffect(()=>{latest.current=props;});
 const callbacks=useMemo(()=>({
  onSelect:()=>latest.current.onSelect(),
  onGesture:(e:RPointer,type:Gesture['type'])=>latest.current.onGesture(e,type),
  onEdit:(value:boolean)=>latest.current.onEdit(value),
  onChange:(patch:Partial<Card>)=>latest.current.onChange(patch),
  onAction:(action:string)=>latest.current.onAction(action),
  onMeasure:(id:string,height:number)=>latest.current.onMeasure(id,height),
  onReference:(boardId:string,cardId:string)=>latest.current.onReference?.(boardId,cardId),
  onRevealComplete:()=>latest.current.onRevealComplete?.(),
  onLeave:()=>latest.current.onLeave?.(),
  onResolveAiChange:async (accept:boolean)=>{await latest.current.onResolveAiChange?.(accept);},
 }),[]);
 return <MemoCardView {...props} {...callbacks}/>;
}
function Workspace(){
 const {language}=useI18n();
 const platform=useDesktopPlatform();
 const shortcut=(label:string)=>formatKeyboardShortcut(label,platform);
 const {limits:noteFitLimits}=useNoteSizePreferences();
 const {navigate,activePage,atlasOpen,showBoards,setShowBoards,libraryMode,setLibraryMode}=useWorkspaceNavigation();
 const databasesOpen=activePage==='databases'||activePage.startsWith('database:');
 const [databases,setDatabases]=useState<WorkspaceDatabase[]>([]);
 const [activeDatabaseId,setActiveDatabaseId]=useState<string|null>(null);
 const [renameDatabaseId,setRenameDatabaseId]=useState<string|null>(null);
 const [deleteDatabaseId,setDeleteDatabaseId]=useState<string|null>(null);
 const updateDatabase=useCallback((id:string,change:(current:WorkspaceDatabase)=>WorkspaceDatabase)=>setDatabases(current=>{let changed=false;const next=current.map(database=>{if(database.id!==id)return database;const updated=change(database);if(updated!==database)changed=true;return updated;});return changed?next:current;}),[]);
 const [flashlightOn,setFlashlightOn]=useState(false);
 const [flashlightLevel,setFlashlightLevel]=useState<FlashlightLevel>(2);
 const [sectionTool,setSectionTool]=useState(false),[sectionDraft,setSectionDraft]=useState<{x:number;y:number;width:number;height:number}|null>(null);
 const [sectionEdit,setSectionEdit]=useState<string|null>(null),[sectionName,setSectionName]=useState('');
 const [sectionColorPicker,setSectionColorPicker]=useState<string|null>(null);
 const [selectedSection,setSelectedSection]=useState<string|null>(null);
 const [deletedBoards,setDeletedBoards]=useState<DeletedBoard[]>([]),[recycleOpen,setRecycleOpen]=useState(false);
 const [storageReady,setStorageReady]=useState(false),[settingsOpen,setSettingsOpen]=useState(false),[saveStatus,setSaveStatus]=useState<SaveStatus>('loading'),[saveError,setSaveError]=useState(''),[pdfMarks,setPdfMarks]=useState<Record<string,PdfMark[]>>({});const [repository]=useState(()=>new LocalWorkspaceRepository());const saveSequence=useRef(0);const untitledIndex=useRef(1),snapshotRef=useRef<WorkspaceSnapshot|null>(null),storageWarning=useRef(false);
 const [renameNewBoardId,setRenameNewBoardId]=useState<string|null>(null);
 const [workspaceFilesState,setWorkspaceFilesState]=useState<WorkspaceFiles|undefined>(undefined);
 const workspaceFilesRef=useRef<WorkspaceFiles|undefined>(undefined);
 const homeFileInput=useRef<HTMLInputElement>(null),homeImportFolder=useRef<string|null>(null);
 const obsidianImportController=useRef<AbortController|null>(null);
 const obsidianFolderInput=useRef<HTMLInputElement>(null),obsidianZipInput=useRef<HTMLInputElement>(null),obsidianImportFolder=useRef<string|null>(null);
 const [obsidianReport,setObsidianReport]=useState<{notes:number;attachments:number;skipped:number;warnings:{path:string;message:string}[]}|null>(null);
 const changeWorkspaceFiles=(next:WorkspaceFiles)=>{workspaceFilesRef.current=next;setWorkspaceFilesState(next);if(snapshotRef.current)snapshotRef.current={...snapshotRef.current,files:next};};

 const [pendingPaste,setPendingPaste]=useState<{card:Card;point:Point}|null>(null);
 const [libraryDragging,setLibraryDragging]=useState(false);
 const {open,setOpen,toggleSidebar,isMobile,openMobile,setOpenMobile}=useSidebar();
 const [initialWorkspace]=useState(createInitialWorkspace);const seedRetirementVersion=useRef(initialWorkspace.seedRetirementVersion);const [board,setBoard]=useState<Board>(()=>({id:'empty-workspace',title:'Untitled',cards:[],edges:[]}));const savedBoards=useRef<Board[]>(initialWorkspace.boards);const [boardList,setBoardList]=useState(savedBoards.current.map(({id,title,pinnedAt})=>({id,title,pinnedAt})));const boardRef=useRef(board);boardRef.current=board;
 const [view,setRenderedView]=useState<View>({x:0,y:0,zoom:CANVAS_ZOOM_BASE});
 const [viewQueue]=useState(()=>{let latest:View={x:0,y:0,zoom:CANVAS_ZOOM_BASE};return {...createCanvasViewQueue(()=>latest,next=>{latest=next;},setRenderedView,callback=>requestAnimationFrame(callback),frame=>cancelAnimationFrame(frame)),read:()=>latest};});
 const [tabViews]=useState(createBoardTabViewState);
 const pendingViewFrame=useRef<number|null>(null),viewNavigationEpoch=useRef(0);
 const flushWheelZoom=useRef<()=>void>(()=>{});
 const [readingSessionReset,setReadingSessionReset]=useState(0);
 const readingBoardIds=useMemo(()=>boardList.map(item=>item.id),[boardList]);
 const readView=viewQueue.read;
 const setView=viewQueue.set;
 useEffect(()=>()=>{viewQueue.cancel();if(pendingViewFrame.current!==null)cancelAnimationFrame(pendingViewFrame.current);},[viewQueue]);
 const [citation,setCitation]=useState<Citation|null>(null),[researchFocus,setResearchFocus]=useState<string|null>(null);
 const [selected,setCardSelected]=useState<string|null>(null);const setSelected=useCallback((id:string|null)=>{setCardSelected(id);if(id)setSelectedSection(null);},[]);const [multi,setMulti]=useState<string[]>([]);const [marquee,setMarquee]=useState<{x:number;y:number;width:number;height:number}|null>(null);const [editing,setEditing]=useState<string|null>(null);
 const [imageAiTarget,setImageAiTarget]=useState<HTMLDivElement|null>(null);
 const [canvasAiDocked,setCanvasAiDocked]=useState(false);const [aiMode,setAiMode]=useState<'closed'|'floating'|'sidebar'>('closed');const [aiRequest,setAiRequest]=useState<{nonce:number;cardId:string|null;cardIds?:string[];boardId:string;intent?:'reference'}>({nonce:0,cardId:null,boardId:board.id});
 const openAi=(cardId:string|null=null,mode:'floating'|'sidebar'='sidebar',cardIds?:string[])=>{navigate('canvas');setShowBoards(false);setLibraryMode(null);setEditing(null);setAiMode(mode);setAiRequest(r=>({nonce:r.nonce+1,cardId,cardIds,boardId:boardRef.current.id}));};
 const askCanvasAi=(cardIds:string[])=>{setEditing(null);setAiRequest(previous=>({nonce:previous.nonce+1,cardId:null,cardIds,boardId:boardRef.current.id,intent:'reference'}));};
 const [documentImporting,setDocumentImporting]=useState(false);const [uploadOpen,setUploadOpen]=useState(false),[fileDrag,setFileDrag]=useState(false);const fileDragDepth=useRef(0);const fileQueue=useRef<Promise<void>>(Promise.resolve());const [fileImports,setFileImports]=useState(0),[fileImportProgress,setFileImportProgress]=useState<LocalImportProgress|null>(null);
 const [uploadTarget,setUploadTarget]=useState<{boardId:string;point:Point}|null>(null);const fileInput=useRef<HTMLInputElement>(null),filePickerTarget=useRef<{boardId:string;point:Point;kind:MediaCreationKind|null}|null>(null);const fileImportControllers=useRef(new Set<AbortController>()),videoPasteControllers=useRef(new Set<AbortController>());
 useEffect(()=>()=>{for(const controllers of [videoPasteControllers.current,fileImportControllers.current]){controllers.forEach(controller=>controller.abort());controllers.clear();}},[]);
 useEffect(()=>{const input=fileInput.current;if(!input)return;const cancel=()=>{filePickerTarget.current=null;};input.addEventListener('cancel',cancel);return()=>input.removeEventListener('cancel',cancel);},[]);
 const [pinnedId,setPinnedIdState]=useState<string|null>(null);
 const [informationOpen,setInformationOpen]=useState(false),[informationRefs,setInformationRefs]=useState<InformationSidebarReference[]>([]);
 const [informationFocus,setInformationFocus]=useState<{key:string;request:object}|null>(null);
 const setPinnedId=(id:string|null)=>{setPinnedIdState(id);if(!id){setInformationOpen(false);return;}const owner=savedBoards.current.find(item=>item.cards.some(card=>card.id===id));const ownerId=owner?.id||'external-pdf-sources';setInformationRefs(previous=>addInformationSidebarCard(previous,ownerId,id));setInformationFocus({key:informationSidebarKey(ownerId,id),request:{nonce:Date.now()}});setInformationOpen(true);};
 const [externalPdf,setExternalPdf]=useState<Card|null>(null),[pdfFocus,setPdfFocus]=useState<PdfMark|undefined>();const pdfFocusUrl=useRef<string|undefined>(undefined);
 const [readId,setReadId]=useState<string|null>(null),[translationId,setTranslationId]=useState<string|null>(null);
 const [expandedDatabaseCard,setExpandedDatabaseCard]=useState<{boardId:string;cardId:string}|null>(null);
 const [databasePicker,setDatabasePicker]=useState<{boardId?:string;databaseId?:string;viewId?:string;point?:Point}|null>(null);
 const [contentReturnBoard,setContentReturnBoard]=useState<string|null>(null);
 useEffect(()=>{const file=activePage.startsWith('content:')?workspaceFilesRef.current?.contents.find(item=>contentEntryId(item.id)===activePage):undefined;if(translationId&&readId!==translationId&&file?.card.id!==translationId)setTranslationId(null);},[readId,translationId,activePage]);
 const openTranslation=(id:string)=>{setReadId(id);setTranslationId(id);setAiMode('closed');};const [searchOpen,setSearchOpen]=useState(false);const [query,setQuery]=useState('');const [globalSearchOpen,setGlobalSearchOpen]=useState(false);
 const [helpOpen,setHelpOpen]=useState(false);const [notice,setNotice]=useState('');const [connecting,setConnecting]=useState<string|null>(null);
 const [connectionMenu,setConnectionMenu]=useState<{from:string;point:Point}|null>(null);
 const [wire,setWire]=useState<{from:string;point:Point;target?:string}|null>(null);const [edgeSelected,setEdgeSelected]=useState<string|null>(null);
 const [connectionFeedback,setConnectionFeedback]=useState<Record<string,number>>({});
 const [space,setSpace]=useState(false);const [dragging,setDragging]=useState(false);const [sizes,setSizes]=useState<Record<string,number>>({});const currentSizes=useRef(sizes);currentSizes.current=sizes;
 const [canvasSize,setCanvasSize]=useState({width:0,height:0});
 const [cardToolbarHost,setCardToolbarHost]=useState<HTMLDivElement|null>(null);
 const toolbarLayout=useCanvasToolbarLayout(cardToolbarHost);
 const canvasRef=useRef<HTMLDivElement>(null);const aiCanvasFeedback=useAiCanvasFeedback(canvasRef,board);const gesture=useRef<Gesture|null>(null);const spaceRef=useRef(false);
 const noteMotion=useNoteMotion(board.id,canvasRef);
 useEffect(()=>{const surface=canvasRef.current;if(!surface)return;let frame=0;const measureSurface=()=>{frame=0;const width=surface.clientWidth,height=surface.clientHeight;setCanvasSize(previous=>previous.width===width&&previous.height===height?previous:{width,height});};const observer=new ResizeObserver(()=>{if(!frame)frame=requestAnimationFrame(measureSurface);});observer.observe(surface);measureSurface();return()=>{observer.disconnect();cancelAnimationFrame(frame);};},[]);
 const closeFlashlight=useCallback(()=>{const g=gesture.current;if(g?.flashlight){gesture.current=null;setDragging(false);const surface=canvasRef.current;if(surface?.hasPointerCapture(g.pointer))surface.releasePointerCapture(g.pointer);}setFlashlightOn(false);},[]);
 const history=useRef<Board[]>([]);const future=useRef<Board[]>([]);const [historyState,setHistoryState]=useState({undo:0,redo:0});
 const appliedAgentActions=useRef(new Set<string>());
 const [aiRecordsRequest,setAiRecordsRequest]=useState(0);
 const [thesisDialogRequest,setThesisDialogRequest]=useState(0);
 const measure=useCallback((id:string,h:number)=>setSizes(prev=>prev[id]===h?prev:{...prev,[id]:h}),[]);
 // Board updates and editor snapshots are immutable, so history shares unchanged metadata.
 const record=(before:Board)=>{history.current=[...history.current.slice(-49),before];future.current=[];setHistoryState({undo:history.current.length,redo:0});};
 const commit=(fn:(b:Board)=>Board)=>{const before=boardRef.current;const after=fn(before);if(after===before)return;noteMotion.prepare(before,after);record(before);applyBoard(before,after);};
 const applyBoard=(before:Board,after:Board)=>{after=reconcileThesisEdits(before,after);after=retainAiOperations(before,after);savedBoards.current=reconcileShared(before,{...dateAddedCards(before,after,savedBoards.current),updatedAt:new Date().toISOString()},savedBoards.current);const next=savedBoards.current.find(b=>b.id===after.id)!;boardRef.current=next;setBoard(next);};
 const flash=(message:string)=>setNotice(message);
 const [downloadError,setDownloadError]=useState(false);
 const downloadAttachment=(card:Card)=>{void downloadCardAttachment(card).catch(()=>setDownloadError(true));};
 useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),3200);return ()=>clearTimeout(timer);},[notice]);
 useEffect(()=>{scheduleBoardView(()=>fit());},[]);
 const local=(e:{clientX:number;clientY:number}):Point=>{const r=canvasRef.current!.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};};
 const center=():Point=>({x:(canvasRef.current?.clientWidth||1000)/2,y:(canvasRef.current?.clientHeight||800)/2});
 const zoom=(factor:number)=>setView(v=>zoomAt(v,center(),v.zoom*factor));
 const focusCard=(card:Card)=>{setMulti([]);setSelectedSection(null);const c=center();const z=Math.min(CANVAS_ZOOM_BASE,(c.x*2-120)/card.width,(c.y*2-140)/(sizes[card.id]||520));setView({zoom:z,x:c.x-(card.x+card.width/2)*z,y:c.y-(card.y+(sizes[card.id]||520)/2)*z});setSelected(card.id);};
 const fit=()=>{const cards=boardRef.current.cards;if(!cards.length){setView({x:0,y:0,zoom:CANVAS_ZOOM_BASE});return;}const minX=Math.min(...cards.map(c=>c.x)),minY=Math.min(...cards.map(c=>c.y));const maxX=Math.max(...cards.map(c=>c.x+c.width)),maxY=Math.max(...cards.map(c=>c.y+(currentSizes.current[c.id]||c.height||300)));const c=center(),z=clamp(Math.min((c.x*2-180)/(maxX-minX),(c.y*2-160)/(maxY-minY),CANVAS_ZOOM_BASE),CANVAS_ZOOM_MIN,CANVAS_ZOOM_MAX);setView({zoom:z,x:c.x-(minX+maxX)/2*z,y:c.y-(minY+maxY)/2*z});};
 const scheduleBoardView=(action:()=>void,targetId=boardRef.current.id)=>{
  if(pendingViewFrame.current!==null)cancelAnimationFrame(pendingViewFrame.current);
  const epoch=viewNavigationEpoch.current;
  pendingViewFrame.current=requestAnimationFrame(()=>{pendingViewFrame.current=null;if(viewNavigationEpoch.current===epoch&&boardRef.current.id===targetId)action();});
 };
 const settleCanvasNavigation=()=>{
  flushWheelZoom.current();viewNavigationEpoch.current++;
  if(pendingViewFrame.current!==null)cancelAnimationFrame(pendingViewFrame.current);
  pendingViewFrame.current=null;viewQueue.cancel();
  const previous=gesture.current;gesture.current=null;
  if(previous&&canvasRef.current?.hasPointerCapture(previous.pointer))canvasRef.current.releasePointerCapture(previous.pointer);
  spaceRef.current=false;setSpace(false);setDragging(false);setMarquee(null);setSectionDraft(null);setWire(null);setConnecting(null);
 };
 const rememberCurrentTab=()=>{
  if(activePage!=='canvas'||!savedBoards.current.some(item=>item.id===boardRef.current.id))return;
  tabViews.remember(boardRef.current.id,{view:readView(),readId,externalPdf,sizes:currentSizes.current,aiMode,informationOpen,pinnedId});
 };
 const restoreTabView=(next:Board)=>{
  const externalIds=savedBoards.current.flatMap(item=>item.cards.flatMap(card=>card.pdfExcerpt?[card.pdfExcerpt.sourceId]:[]));
  const state=tabViews.restore(next,externalIds);
  currentSizes.current=state?.sizes||{};setSizes(currentSizes.current);
  // Translation panes restore their reader snapshot without replaying a new AI request.
  setReadId(state?.readId||null);setTranslationId(null);setExternalPdf(state?.externalPdf||null);
  setPinnedIdState(state?.pinnedId||null);setInformationOpen(state?.informationOpen||false);setAiMode(state?.aiMode||'closed');setCitation(null);setPdfFocus(undefined);pdfFocusUrl.current=undefined;
  if(state)setView(state.view);else{setView({x:0,y:0,zoom:CANVAS_ZOOM_BASE});scheduleBoardView(()=>fit(),next.id);}
 };
 const createCard=(point?:Point,kind:Card['kind']='note',values?:Partial<Pick<Card,'title'|'body'|'blocks'|'sourceContentId'>>)=>{setMulti([]);setSelectedSection(null);const pos=point||toWorld(center(),readView());const id=crypto.randomUUID();const card:Card={id,title:values?.title??'Untitled',body:values?.body||'',...(values?.sourceContentId?{sourceContentId:values.sourceContentId}:{}),...(values?.blocks?{blocks:values.blocks}:{}),width:360,x:pos.x-180,y:pos.y-80,kind,...(kind==='note'?{contentRole:'notePage' as const}:{})};commit(b=>({...b,cards:[...b.cards,card]}));setSelected(id);setEditing(values?null:id);return id;};
 const addImportedCard=(imported:ImportedCard,index:number,position?:Point,targetId=boardRef.current.id)=>{const current=savedBoards.current.map(item=>item.id===boardRef.current.id?boardRef.current:item);const result=appendMediaCard(current,targetId,imported,position||toWorld(center(),readView()),index,crypto.randomUUID());if(!result)throw new Error(t('The original whiteboard was deleted. Restore it before adding this card.','原画板已删除，请恢复后再添加卡片。'));if(boardRef.current.id===targetId){commit(()=>result.boards.find(item=>item.id===targetId)!);setSelected(result.card.id);setMulti([]);setEdgeSelected(null);setEditing(null);}else{savedBoards.current=result.boards;setBoardList(result.boards.map(({id,title,pinnedAt})=>({id,title,pinnedAt})));}};
 const importDestination=(point=toWorld(center(),readView()))=>({boardId:boardRef.current.id,point});
 const chooseLocalFiles=(kind:MediaCreationKind|null,target=importDestination())=>{if(!fileInput.current)return;filePickerTarget.current={...target,kind};fileInput.current.accept=kind?mediaFileAccept[kind]:'.docx,.doc,.pdf,.txt,.md,.png,.jpg,.jpeg,.webp,.gif,.mp4,.webm,.mov';fileInput.current.click();};
 const openUpload=(kind:MediaCreationKind|null=null)=>{if(kind==='video'){if(documentImporting){setUploadOpen(true);return;}setUploadTarget(importDestination());setUploadOpen(true);}else chooseLocalFiles(kind);};
 const addTranslationCard=(imported:ImportedCard,source:Card,boardId:string)=>{
  if(boardRef.current.id!==boardId)throw new Error(t("The whiteboard has changed. Return to the original whiteboard to save the translation.", "画板已切换，请返回原画板后保存译文。"));
  const position={x:source.x+source.width+32,y:source.y};
  for(let i=0;i<=boardRef.current.cards.length;i++){
   const collisions=boardRef.current.cards.filter(card=>card.x<position.x+360&&card.x+card.width>position.x&&card.y<position.y+560&&card.y+(sizes[card.id]||card.height||560)>position.y);
   if(!collisions.length)break;
   position.x=Math.max(...collisions.map(card=>card.x+card.width))+32;
  }
  addImportedCard(imported,0,{x:position.x+180,y:position.y+160});flash(t("Translation saved as a new PDF card", "译文已保存为新的 PDF 卡片"));
 };
 const uploadDatabaseFiles=useCallback(async(databaseId:string,recordId:string,propertyId:string,incoming:File[])=>{
  if(!incoming.length)return;
  if(incoming.some(file=>file.size>50*1024*1024))throw new Error(t('Each file must be 50 MB or smaller.','每个文件不能超过 50 MB。'));
  const controller=new AbortController();fileImportControllers.current.add(controller);setFileImports(count=>count+1);
  try{
   const stored=incoming.map(file=>({id:crypto.randomUUID(),name:file.name||'Attachment',type:file.type,size:file.size,blob:file,createdAt:Date.now()}));
   await writeStoredFiles(stored);
   if(controller.signal.aborted)return;
   const database=snapshotRef.current?.databases?.find(item=>item.id===databaseId);
   if(!database?.records.some(item=>item.id===recordId)||!database.properties.some(item=>item.id===propertyId&&item.type==='files'))throw new Error(t('The record or file property was removed. Files were not attached.','记录或附件字段已被移除，文件未附加。'));
   const attachments:DatabaseFile[]=stored.map(file=>({url:fileUrl(file),name:file.name,type:file.type,size:file.size}));
   updateDatabase(databaseId,current=>{
    const record=current.records.find(item=>item.id===recordId);
    if(!record||!current.properties.some(item=>item.id===propertyId&&item.type==='files'))return current;
    const files=(record.values[propertyId]||[]) as DatabaseFile[];
    return patchDatabaseRecord(current,recordId,{values:{[propertyId]:[...files,...attachments]}});
   });
  }finally{fileImportControllers.current.delete(controller);if(!controller.signal.aborted)setFileImports(count=>count-1);}
 },[updateDatabase,t]);
 const importLocalFiles=(incoming:File[],target=importDestination(),kind:MediaCreationKind|null=null)=>{
  if(!incoming.length)return;
  const files=[...incoming],controller=new AbortController();fileImportControllers.current.add(controller);setFileImports(count=>count+1);
  const run=async()=>{
   try{
    if(controller.signal.aborted)return;
    const {importFile}=await import('./file-import');
    const {cards,errors}=await importLocalFileBatch(files,importFile,{kind,signal:controller.signal,onProgress:progress=>setFileImportProgress(progress)});
    if(controller.signal.aborted)return;
    if(cards.length){
     const current=savedBoards.current.map(item=>item.id===boardRef.current.id?boardRef.current:item);
     const added=appendImportedMediaBatch(current,target.boardId,cards.map(card=>card.kind==='note'?{...card,contentRole:'notePage' as const}:card),target.point,()=>crypto.randomUUID(),{measuredHeights:currentSizes.current});
     if(!added){flash(t('The original whiteboard was deleted. Restore it before adding these files.','原画板已删除，文件未添加。请恢复画板后重试。'));return;}
     if(boardRef.current.id===target.boardId){commit(()=>added.boards.find(item=>item.id===target.boardId)!);setSelected(added.cards.at(-1)!.id);setMulti([]);setEdgeSelected(null);setEditing(null);}
     else{savedBoards.current=added.boards;setBoardList(added.boards.map(({id,title,pinnedAt})=>({id,title,pinnedAt})));}
     // The close/export handlers may run before React paints the batch.
     if(snapshotRef.current)snapshotRef.current={...snapshotRef.current,boards:savedBoards.current};
    }
    const details=errors.map(error=>`${error.name}: ${error.message}`).join(' / ');
    flash(errors.length?t('Added {count} cards. {errors}','已添加 {count} 张卡片。{errors}',{count:cards.length,errors:details}):t('Added {count} cards · ⌘Z to undo','已添加 {count} 张卡片 · ⌘Z 撤销',{count:cards.length}));
   }catch(error){if(!controller.signal.aborted)flash(t('File import failed: {error}','文件导入失败：{error}',{error:error instanceof Error?error.message:t('Please try again','请重试')}));}
   finally{fileImportControllers.current.delete(controller);if(!controller.signal.aborted){setFileImports(count=>count-1);if(!fileImportControllers.current.size)setFileImportProgress(null);}}
  };
  fileQueue.current=fileQueue.current.then(run,run);
 };
 useEffect(()=>{
  const paste=(event:ClipboardEvent)=>{
   if(event.defaultPrevented||activePage!=='canvas'||openMobile||atlasOpen||!storageReady||showBoards||libraryMode==='page'||readId||settingsOpen||uploadOpen||searchOpen||globalSearchOpen||helpOpen||recycleOpen||pendingPaste||gesture.current||!event.clipboardData)return;
   if(editableTarget(event.target)||(event.target instanceof Element&&event.target.closest('.workspace-sidebar,.workspace-board-sheet,.ai-panel,.canvas-side-panel,.pdf-viewer,.research-source-panel,.image-side-panel,[role=dialog],[role=menu]')))return;
   const target=importDestination(),data=event.clipboardData,files=clipboardImages(data);
   if(files.length){event.preventDefault();importLocalFiles(files,target,'image');return;}
   const text=data.getData('text/plain').trim(),html=data.getData('text/html'),share=importXiaohongshuPaste(text);
   const pasteLink=()=>{
    if(share){addImportedCard(share,0,target.point,target.boardId);flash(t('Xiaohongshu note created','已创建小红书笔记卡'));return;}
    if(parseVideoUrl(text)||isBilibiliShortUrl(text)){
     const controller=new AbortController();videoPasteControllers.current.add(controller);
     if(isBilibiliShortUrl(text))flash(t('Resolving video link…','正在解析视频链接…'));
     void resolveVideoUrl(text,controller.signal).then(imported=>{if(controller.signal.aborted)return;if(!imported)throw new Error(t('Use a YouTube or Bilibili video link.','请使用 YouTube 或哔哩哔哩视频网址。'));addImportedCard(imported,0,target.point,target.boardId);flash(t('Video card created · ⌘Z to undo','已创建视频卡 · ⌘Z 撤销'));}).catch(error=>{if(!controller.signal.aborted)flash(translateSystemMessage(error instanceof Error?error.message:t('Could not add this video link. Please try again.','无法添加视频链接，请重试。')));}).finally(()=>videoPasteControllers.current.delete(controller));
    }else if(html.includes('<img'))flash(t('The clipboard only contains an image link. Use Copy Image, then paste it onto the whiteboard.','剪贴板只有图片链接。请使用“复制图片”，再粘贴到画板。'));
   };
   const readImages=getDesktopBridge()?.getClipboardImages;
   if(readImages){
    event.preventDefault();
    void readImages().then(images=>{if(images.length)importLocalFiles(images.map(image=>new File([new Uint8Array(image.bytes)],image.name,{type:image.type})),target,'image');else pasteLink();}).catch(()=>flash(t('Could not paste the image. Copy it again and retry.','图片粘贴失败，请重新复制图片后重试。')));
   }else{if(share||parseVideoUrl(text)||isBilibiliShortUrl(text))event.preventDefault();pasteLink();}
  };
  window.addEventListener('paste',paste);return()=>window.removeEventListener('paste',paste);
 });
 const undo=()=>{const prev=history.current.pop();if(!prev)return;setSelectedSection(null);setSectionColorPicker(null);noteMotion.clear();future.current.push(boardRef.current);applyBoard(boardRef.current,prev);setEditing(null);setSelected(null);setMulti([]);setConnecting(null);setHistoryState({undo:history.current.length,redo:future.current.length});};
 const redo=()=>{const next=future.current.pop();if(!next)return;setSelectedSection(null);setSectionColorPicker(null);noteMotion.clear();history.current.push(boardRef.current);applyBoard(boardRef.current,next);setHistoryState({undo:history.current.length,redo:future.current.length});};
 const updateCard=(id:string,patch:Partial<Card>)=>{const before=boardRef.current;const next=patchCanvasCard(before,id,patch,savedBoards.current);if(next.board===before)return;noteMotion.prepare(before,next.board);record(before);savedBoards.current=next.boards;boardRef.current=next.board;
 // Keep the final keystroke available to pagehide/export before React paints.
 if(snapshotRef.current)snapshotRef.current={...snapshotRef.current,boards:next.boards};
 setBoard(next.board);};
 const updateVideoCaptions=(boardId:string,id:string,patch:Partial<Card>,expectedVideo:NonNullable<Card['video']>)=>{if(boardRef.current.id!==boardId)return false;const current=boardRef.current.cards.find(card=>card.id===id);if(current?.kind!=='video'||!canReplaceVideoCaptions(current.video,expectedVideo)||!patch.video?.transcriptUrl||!patch.video.subtitleUrl)return false;updateCard(id,{video:{...current.video!,transcriptUrl:patch.video.transcriptUrl,subtitleUrl:patch.video.subtitleUrl}});return true;};
 const addEdge=(from:string,to:string)=>{try{const before=boardRef.current;const next=connect(before,from,to);setConnecting(null);if(next===before)return;commit(()=>next);setConnectionFeedback(v=>({...v,[`${from}:${to}`]:Date.now()}));flash(t("Cards connected", "卡片已连接"));}catch(e){flash((e as Error).message);}};
 const selectEdge=(id:string)=>{setSelectedSection(null);setEdgeSelected(id);setSelected(null);setMulti([]);setEditing(null);};
 const openWorkspacePage=(page:string)=>{if(!page.startsWith('content:'))setContentReturnBoard(null);settleCanvasNavigation();rememberCurrentTab();setFlashlightOn(false);setReadId(null);setTranslationId(null);setEditing(null);setAiMode('closed');setPinnedId(null);setCitation(null);setOpenMobile(false);navigate(page);};
 const dailyReaderReturn=useRef(false);
 function openContent(identity:string,returnBoardId?:string|null){if(!activePage.startsWith('content:'))dailyReaderReturn.current=activePage==='daily';const next=prepareWorkspaceContentOpen(workspaceFilesRef.current,savedBoards.current,identity,{page:activePage,boardId:boardRef.current.id,readerReturnBoardId:contentReturnBoard},returnBoardId);if(!next)return;setContentReturnBoard(next.returnBoardId);changeWorkspaceFiles(next.files);openWorkspacePage(contentEntryId(next.content.id));return next.content;}
 function closeContent(){const returnBoardId=contentReturnBoard;setContentReturnBoard(null);if(returnBoardId&&savedBoards.current.some(item=>item.id===returnBoardId))selectTab(returnBoardId);else openWorkspacePage(dailyReaderReturn.current?'daily':'boards');}
 const copySelectedImage=async(card:Card,cut=false)=>{
  if(!copyableCanvasImage(card))return;
  const ownerId=boardRef.current.id,navigationEpoch=viewNavigationEpoch.current;
  try{
   await copyCanvasImage(card.image!);
   // Finish cutting only in the initiating board, and only if that image is unchanged.
   const canCut=cut&&navigationEpoch===viewNavigationEpoch.current&&ownerId===boardRef.current.id&&boardRef.current.cards.find(item=>item.id===card.id)===card;
   if(canCut){commit(b=>removeCards(b,[card.id]));setSelected(null);setMulti([]);setEditing(null);}
   flash(canCut?t('Image cut · Paste to place it · ⌘Z to undo','图片已剪切 · 粘贴即可放入画板 · ⌘Z 撤销'):t('Image copied · Paste to place it','图片已复制 · 粘贴即可放入画板'));
  }catch{flash(t('Could not copy the image. The original is kept.','图片复制失败，原图片已保留。'));}
 };
 const act=(card:Card,action:string)=>{if(action==='download'){downloadAttachment(card);return;}if(action==='rotate-image'&&card.kind==='image'){const current=boardRef.current.cards.find(item=>item.id===card.id);if(current)updateCard(card.id,{imageRotation:((Number.isFinite(current.imageRotation)?current.imageRotation!:0)-45+360)%360});return;}if(action==='copy-image'||action==='cut-image'){void copySelectedImage(card,action==='cut-image');return;}if(isDatabaseCard(card)){if(action==='read'){if(databases.some(database=>database.id===card.databaseRef?.databaseId)){setEditing(null);setExpandedDatabaseCard({boardId:boardRef.current.id,cardId:card.id});}else flash(t('This database is no longer available','原多维表已不存在'));return;}if(action==='chat'||action==='pin')return;}if(action==='chat')askCanvasAi([card.id]);if(action==='note-source'&&card.sourceContentId)window.dispatchEvent(new CustomEvent(openContentLinkEvent,{detail:card.sourceContentId}));if(action==='pdf-source'&&card.pdfExcerpt){const source=card.pdfExcerpt;const original=savedBoards.current.flatMap(b=>b.id===boardRef.current.id?boardRef.current.cards:b.cards).find(c=>c.pdf?.url===source.pdf.url);const target=original||{id:source.sourceId,title:source.sourceTitle,body:'',kind:'pdf' as const,pdf:source.pdf,x:0,y:0,width:360};setExternalPdf(target);pdfFocusUrl.current=source.pdf.url;setPdfFocus({...source.mark});setLibraryMode(null);setPinnedId(target.id);setCitation(null);setEditing(null);if(aiMode!=='closed')setAiMode('sidebar');}if(action==='pin'){setPdfFocus(undefined);setLibraryMode(null);if(aiMode!=='closed')setAiMode('sidebar');setCitation(null);setPinnedId(card.id);setEditing(null);}if(action==='duplicate'){const copied={...card,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),creationDateSource:'actual' as const,sharedId:undefined,obsidianSource:undefined,pdfExcerpt:card.pdfExcerpt?{...card.pdfExcerpt,readingNote:undefined,independent:true}:undefined,id:crypto.randomUUID(),x:card.x+card.width+80,y:card.y+20,title:isDatabaseCard(card)?card.title:card.title+' — Copy'};commit(b=>({...b,cards:[...b.cards,copied]}));setMulti([]);setSelected(copied.id);setEditing(null);flash(t("Card duplicated", "卡片已复制"));}if(action==='remove'){removeCanvasCards([card.id]);return;}if(action==='recycle'){recycleCanvasCards([card.id]);return;}if(action==='read'){openContent(cardIdentity(card));return;}if(action==='fit')focusCard(card);if(action==='connect'){setConnecting(card.id);flash(t("Choose another card to connect · Esc to cancel", "选择另一张卡片连接 · Esc 取消"));}};
 const selectedCanvasIds=()=>boardRef.current.cards.filter(card=>multi.length?multi.includes(card.id):card.id===selected).map(card=>card.id);
 const removeCanvasCards=(ids:string[])=>{
  if(!ids.length)return;
  // Capture even the final edit/new card before its last board reference disappears.
  changeWorkspaceFiles(syncWorkspaceFiles(workspaceFilesRef.current,savedBoards.current));
  commit(b=>removeCards(b,ids));
  if(pinnedId&&ids.includes(pinnedId))setPinnedIdState(null);
  if(citation?.cardId&&ids.includes(citation.cardId))setCitation(null);
  cancelCanvasConnection();setSelected(null);setMulti([]);setEditing(null);setSelectedSection(null);
  flash(t('{count} references removed · original content retained · ⌘Z to undo','已移除 {count} 个画板引用，原内容保留 · ⌘Z 撤销',{count:ids.length}));
 };
 const removeSelection=()=>removeCanvasCards(selectedCanvasIds());
 const recycleCanvasCards=(ids:string[])=>{
  const cards=boardRef.current.cards.filter(card=>ids.includes(card.id));
  if(!cards.length)return;
  if(cards.some(isDatabaseCard)){flash(t('Deselect database links before moving cards to trash.','多维表暂不支持回收，请先取消选中多维表。'));return;}
  recycleFileContents(cards.map(cardIdentity));
 };

 const duplicateSelection=()=>{const copied=duplicateSelectedCards(boardRef.current,multi,sizes);if(!copied.newIds.length)return;commit(()=>copied.board);setMulti(copied.newIds);setSelected(null);setSelectedSection(null);setEditing(null);flash(t("{count} cards duplicated","已复制 {count} 张卡片",{count:copied.newIds.length}));};
 const arrangeSelection=(arrangement:SelectionArrangement)=>{setEditing(null);commit(b=>arrangement==='grid'?gridSelectedCards(b,multi,sizes):alignSelectedCards(b,multi,arrangement,sizes));};
 const chatSelection=()=>{const ids=boardRef.current.cards.filter(card=>multi.includes(card.id)).map(card=>card.id);if(ids.length>1)askCanvasAi(ids);};
 const deleteSelectedSection=()=>{if(!selectedSection)return;commit(b=>removeSection(b,selectedSection));setSelectedSection(null);setSectionColorPicker(null);setSectionEdit(null);flash(t("Section deleted · Cards kept · ⌘Z to undo","分区已删除，卡片保留 · ⌘Z 撤销"));};
 const startGesture=(e:RPointer,type:Gesture['type'],card?:Card)=>{const actual=spaceRef.current||e.button===1||e.button===2?'pan':type;if(actual!=='pan'&&actual!=='section-move'&&actual!=='section-resize')setSelectedSection(null);const focused=document.activeElement;const cardElement=card?.kind==='note'?(e.currentTarget as HTMLElement).closest<HTMLElement>('article'):null;setEditing(null);
 // Finish editing without leaving the card when its own border is dragged.
 // The focus transfer gives blur a relatedTarget inside the same article.
 if((actual==='resize'||actual==='move')&&focused&&cardElement?.contains(focused))cardElement.focus({preventScroll:true});else if(focused instanceof HTMLElement)focused.blur();
 const image=actual==='resize'&&card?.kind==='image'&&!card.pdfExcerpt?(e.currentTarget as HTMLElement).parentElement?.querySelector('img'):null;e.preventDefault();e.stopPropagation();const p=local(e);const noteClick=card&&(card.kind==='note'||card.pdfExcerpt)?notePointerIntent(e,readView().zoom):undefined;gesture.current={type:actual,noteClick,ids:card&&multi.includes(card.id)?multi:card?[card.id]:[],start:p,view:readView(),before:actual==='pan'?boardRef.current:clone(boardRef.current),card:card?clone(card):undefined,pointer:e.pointerId,target:e.target,...(image?.naturalWidth&&image.naturalHeight?{resizeCorner:(e.currentTarget as HTMLElement).dataset.resizeCorner as ImageResizeCorner,imageAspect:image.naturalWidth/image.naturalHeight}:{}),...(actual==='pan'&&flashlightOn&&flashlightAvailable?{flashlight:{canCycle:e.button===0&&!spaceRef.current,dragged:false}}:{}),...(actual==='resize'&&(card?.kind==='note'||card?.kind==='database'||card?.kind==='text')?{resizeEdge:(e.currentTarget as HTMLElement).dataset.resizeEdge as ResizeEdge,resizeHeight:((e.currentTarget as HTMLElement).closest('article') as HTMLElement)?.offsetHeight||sizes[card.id]||card.height||300}:{} )};const pointerTarget=card?.kind==='pdf'&&actual==='move'&&e.target instanceof Element?e.target.closest<HTMLElement>('.pdf-cover')||e.currentTarget:e.currentTarget;gesture.current.captureTarget=pointerTarget as HTMLElement;(pointerTarget as HTMLElement).setPointerCapture(e.pointerId);setDragging(actual!=='move'&&!gesture.current.flashlight?.canCycle);if(actual==='connect'&&card){setConnecting(null);setWire({from:card.id,point:toWorld(p,readView())});}};
 const snapCard=(w:Point,from:string,z:number)=>[...boardRef.current.cards].reverse().find(c=>c.id!==from&&w.x>=c.x-24/z&&w.x<=c.x+c.width+24/z&&w.y>=c.y-16/z&&w.y<=c.y+(sizes[c.id]||c.height||300)+16/z);
 const move=(e:RPointer)=>{const g=gesture.current;if(!g&&flashlightOn)return;if(!g){canvasRef.current?.querySelectorAll<HTMLElement>('.connector').forEach(el=>{const r=el.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,d=Math.hypot(dx,dy),span=el.firstElementChild as HTMLElement;el.style.opacity=d<56?'1':'';if(span)span.style.transform=d<56?`translate(${clamp(dx*.13,-5,5)}px,${clamp(dy*.13,-5,5)}px) scale(1.08)`:'none';});return;}if(g.pointer!==e.pointerId)return;const p=local(e),dx=(p.x-g.start.x)/g.view.zoom,dy=(p.y-g.start.y)/g.view.zoom;
 if(g.type==='section')setSectionDraft(sectionRect(toWorld(g.start,g.view),toWorld(p,g.view)));
 if(g.type==='section-move'&&g.sectionId){setBoard(moveSection(g.before,g.sectionId,g.ids||[],dx,dy));}
 if(g.type==='section-resize'&&g.sectionId&&g.resizeEdge)setBoard(resizeSection(g.before,g.sectionId,g.resizeEdge,dx,dy));
 if(g.type==='select'){const rect={x:Math.min(p.x,g.start.x),y:Math.min(p.y,g.start.y),width:Math.abs(p.x-g.start.x),height:Math.abs(p.y-g.start.y)};setMarquee(rect);const a=toWorld({x:rect.x,y:rect.y},g.view),b=toWorld({x:rect.x+rect.width,y:rect.y+rect.height},g.view);setMulti(g.before.cards.filter(c=>c.x<b.x&&c.x+c.width>a.x&&c.y<b.y&&c.y+(sizes[c.id]||c.height||300)>a.y).map(c=>c.id));}
 if(g.type==='pan'){const next=panView(g,p);if(next){setDragging(true);viewQueue.queue(next);}}
 if(g.type==='move'&&g.card){if(Math.hypot(p.x-g.start.x,p.y-g.start.y)<4&&!g.moved)return;g.moved=true;setDragging(true);const card=g.card;setBoard(b=>({...b,cards:b.cards.map(c=>g.ids?.includes(c.id)?{...c,x:g.before.cards.find(v=>v.id===c.id)!.x+dx,y:g.before.cards.find(v=>v.id===c.id)!.y+dy}:c)}));}
 if(g.type==='resize'&&g.card&&(g.card.kind==='text'||g.card.kind==='note'||g.card.kind==='database')){const card=g.card;const patch=g.resizeEdge?resizeNoteEdge(card,g.resizeEdge,dx,dy,g.resizeHeight!):{width:clamp(card.width+dx,160,1400),height:Math.max(44,(card.height||sizes[card.id]||300)+dy)};setBoard(b=>({...b,cards:b.cards.map(c=>c.id===card.id?{...c,...patch}:c)}));}
 if(g.type==='resize'&&g.card?.kind==='image'&&!g.card.pdfExcerpt&&g.resizeCorner&&g.imageAspect){const patch=resizeImageCorner(g.card,g.resizeCorner,dx,dy,g.imageAspect);setBoard(b=>({...b,cards:b.cards.map(c=>c.id===g.card!.id?{...c,...patch}:c)}));}
 if(g.type==='connect'&&g.card){const w=toWorld(p,g.view),target=snapCard(w,g.card.id,g.view.zoom);setWire({from:g.card.id,point:w,target:target?.id});}
 };
 const end=(e:RPointer,cancel=false)=>{const g=finishCanvasGesture(gesture,e.pointerId);if(!g)return;const p=local(e),distance=Math.hypot(p.x-g.start.x,p.y-g.start.y);setMarquee(null);setSectionDraft(null);setDragging(false);setWire(null);
 if(cancel){if(g.type==='connect'){setConnecting(null);setConnectionMenu(null);return;}if(g.type!=='pan')setBoard(g.before);setView(g.view);return;}
 if(g.type==='pan'){if(flashlightOn&&isFlashlightClick(g,p))setFlashlightLevel(nextFlashlightLevel);else{const next=panView(g,p);if(next)setView(next);}return;}
 if(g.type==='section'){
 const rect=sectionRect(toWorld(g.start,g.view),toWorld(p,g.view));
 if(rect.width*g.view.zoom>=12&&rect.height*g.view.zoom>=12){const section={...rect,id:crypto.randomUUID(),title:`Section ${(g.before.sections?.length||0)+1}`,color:'#ffffff'};commit(b=>({...b,sections:[...(b.sections||[]),section]}));setSectionTool(false);setSelectedSection(section.id);flash(t("Section created with {count} cards","已创建分区，包含 {count} 张卡片",{count:containedCards(rect,g.before.cards,sizes).length}));}return;}
 if(g.type==='section-move'){if(distance>=4){setSectionColorPicker(null);record(g.before);applyBoard(g.before,boardRef.current);}else if(g.sectionId){setBoard(g.before);setSectionColorPicker(id=>id===g.sectionId?null:g.sectionId!);}return;}
 if(g.type==='section-resize'){const change=g.resizeEdge==='left'||g.resizeEdge==='right'?Math.abs(p.x-g.start.x):Math.abs(p.y-g.start.y);if(change>=4){record(g.before);applyBoard(g.before,boardRef.current);}else setBoard(g.before);return;}
 if(g.type==='resize'){const resizeDistance=g.resizeEdge?(g.resizeEdge==='left'||g.resizeEdge==='right'?Math.abs(p.x-g.start.x):Math.abs(p.y-g.start.y)):distance;if(resizeDistance>=4){record(g.before);applyBoard(g.before,boardRef.current);}else setBoard(g.before);return;}
 if(g.type==='move'){if(g.moved){const after=boardRef.current,changed=after.cards.some(card=>g.ids?.includes(card.id)&&g.before.cards.some(before=>before.id===card.id&&(before.x!==card.x||before.y!==card.y)));if(changed){record(g.before);applyBoard(g.before,after);}return;}else if(g.type==='move'&&g.card){if((g.ids?.length||0)>1){setSelected(g.card.id);setEditing(null);return;}if(g.noteClick==='select'){setSelected(g.card.id);setEditing(null);document.querySelector<HTMLElement>(`[data-card-id="${g.card.id}"]`)?.focus({preventScroll:true});return;}setMulti([]);if(g.card.kind==='image'&&!g.card.pdfExcerpt||g.card.kind==='video'||g.card.kind==='pdf'){setSelected(g.card.id);setEditing(null);return;}flushSync(()=>{setEditing(g.card!.id);setSelected(g.card!.id);});const root=document.querySelector<HTMLElement>(`[data-card-id="${g.card.id}"]`);const editor=root?.querySelector<HTMLElement>('[contenteditable=true]');if(g.target instanceof HTMLInputElement||g.target instanceof HTMLTextAreaElement){g.target.focus();}else if(editor){editor.focus();const doc=document as Document&{caretRangeFromPoint?:(x:number,y:number)=>Range|null};const range=doc.caretRangeFromPoint?.(e.clientX,e.clientY);if(range&&editor.contains(range.startContainer)){const selection=window.getSelection();selection?.removeAllRanges();selection?.addRange(range);}}}}

 if(g.type==='connect'&&g.card){const w=toWorld(p,g.view);const target=snapCard(w,g.card.id,g.view.zoom);if(target)addEdge(g.card.id,target.id);else {setConnectionMenu({from:g.card.id,point:p});}}
 };
 useEffect(()=>{const el=canvasRef.current;if(!el)return;let frame=0,pending=0,zoomCap=0,anchor:Point={x:0,y:0};
 const applyZoom=()=>{frame=0;const change=clamp(pending,-zoomCap,zoomCap);pending=0;if(change)setView(v=>zoomAt(v,anchor,v.zoom*Math.exp(change)));};
 const wheel=(e:WheelEvent)=>{if(!e.ctrlKey&&!e.metaKey&&(e.target as HTMLElement).closest('.note.editing .card-scroll,.image-note textarea,.connection-label input'))return;e.preventDefault();const r=el.getBoundingClientRect(),p={x:e.clientX-r.left,y:e.clientY-r.top};if(e.ctrlKey||e.metaKey){const {change,cap}=canvasWheelZoom(e.deltaY,e.deltaMode,el.clientHeight,e.ctrlKey&&!e.metaKey);if(pending&&Math.sign(pending)!==Math.sign(change))pending=0;pending+=change;zoomCap=cap;anchor=p;if(!frame)frame=requestAnimationFrame(applyZoom);}else viewQueue.queue(v=>({...v,x:v.x-e.deltaX,y:v.y-e.deltaY}));};const flush=()=>{cancelAnimationFrame(frame);applyZoom();};flushWheelZoom.current=flush;el.addEventListener('wheel',wheel,{passive:false});return ()=>{el.removeEventListener('wheel',wheel);cancelAnimationFrame(frame);if(flushWheelZoom.current===flush)flushWheelZoom.current=()=>{};};},[viewQueue,setView]);
 useEffect(()=>{if(!readId)return;const close=(e:KeyboardEvent)=>{if(e.key!=='Escape'||e.defaultPrevented||e.isComposing||document.querySelector('[role="dialog"][aria-modal="true"]')||(e.target instanceof Element&&e.target.closest('[role="menu"]')))return;e.preventDefault();setReadId(null);};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close);},[readId]);
 useEffect(()=>{if(!editing)return;const finish=(e:PointerEvent)=>{const target=e.target as HTMLElement;const card=target.closest('[data-card-id]');if(card?.getAttribute('data-card-id')===editing)return;if(!card&&target.closest('.bn-container,.bn-shadcn'))return;(document.activeElement as HTMLElement)?.blur();setEditing(null);};document.addEventListener('pointerdown',finish,true);return()=>document.removeEventListener('pointerdown',finish,true);},[editing]);
 const cancelCanvasConnection=()=>{const cancelled=cancelConnectionGesture(gesture);if(!cancelled&&!connecting&&!connectionMenu&&!wire)return false;setConnecting(null);setConnectionMenu(null);setWire(null);if(cancelled)setDragging(false);setNotice('');canvasRef.current?.focus({preventScroll:true});return true;};
 const cancelCanvasResize=()=>{const g=gesture.current;if(!g||(g.type!=='section-resize'&&!(g.type==='resize'&&g.resizeCorner)))return false;gesture.current=null;setBoard(g.before);setDragging(false);if(g.target instanceof Element&&g.target.hasPointerCapture(g.pointer))g.target.releasePointerCapture(g.pointer);return true;};
 useEffect(()=>{const down=(e:KeyboardEvent)=>{if(e.defaultPrevented||isComposingShortcut(e))return;if(e.key==='Escape'&&(cancelCanvasConnection()||cancelCanvasResize())){e.preventDefault();return;}if(gesture.current)return;if(activePage!=='canvas'||globalSearchOpen||openMobile||atlasOpen||!storageReady||settingsOpen||showBoards||pendingPaste||expandedDatabaseCard||databasePicker||document.querySelector('[role=dialog][aria-modal=true]'))return;if(e.key==='Escape'&&!e.defaultPrevented&&(e.target as HTMLElement)?.closest('.canvas-top-toolbar-dock')){e.preventDefault();setSelected(null);setMulti([]);setEditing(null);return;}if(!e.defaultPrevented&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!editableTarget(e.target)&&(e.target as HTMLElement)?.closest('.canvas-top-toolbar-dock')){e.preventDefault();if(e.shiftKey)redo();else undo();return;}if(libraryMode)return;if(e.key==='Escape'&&!e.defaultPrevented&&editing){(document.activeElement as HTMLElement)?.blur();setEditing(null);return;}if(((e.target as HTMLElement)?.closest('.board-tabs')&&!canvasToolShortcut(e,false))||editableTarget(e.target)||(e.target as HTMLElement)?.closest('.workspace-sidebar,.workspace-board-sheet,.ai-panel,.canvas-side-panel,.pdf-viewer,.pdf-selection-toolbar,.upload-dialog,.research-source-panel,.video-media,.canvas-right-controls,.card-reference-count,.resize-edge,.canvas-top-toolbar-dock,[role=menu]')||searchOpen||readId||helpOpen||recycleOpen)return;const mod=e.ctrlKey||e.metaKey;if(flashlightOn){if(mod&&e.key.toLowerCase()==='f'){e.preventDefault();setSearchOpen(true);}if(e.code==='Space'){e.preventDefault();spaceRef.current=true;setSpace(true);}if(e.key==='+'||e.key==='='){e.preventDefault();zoom(CANVAS_ZOOM_STEP);}if(e.key==='-'){e.preventDefault();zoom(1/CANVAS_ZOOM_STEP);}if(e.key==='0'){e.preventDefault();fit();}return;}if(e.code==='Space'){e.preventDefault();spaceRef.current=true;setSpace(true);}if(e.key==='Escape'){setEdgeSelected(null);setSelectedSection(null);setSectionColorPicker(null);setSectionTool(false);setSectionDraft(null);setSelected(null);setMulti([]);setConnecting(null);setWire(null);setEditing(null);}
 if(mod&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo();return;}
 if(mod&&e.key.toLowerCase()==='f'){e.preventDefault();setSearchOpen(true);return;}
 if(mod&&!e.altKey&&!e.repeat&&['c','x'].includes(e.key.toLowerCase())&&multi.length<2&&selected&&!window.getSelection()?.toString()){const image=boardRef.current.cards.find(card=>card.id===selected);if(copyableCanvasImage(image)){e.preventDefault();void copySelectedImage(image!,e.key.toLowerCase()==='x');return;}}
 if(mod&&e.key.toLowerCase()==='d'&&multi.length>1){e.preventDefault();duplicateSelection();return;}
 if(mod&&e.key.toLowerCase()==='d'&&selected){e.preventDefault();const c=boardRef.current.cards.find(c=>c.id===selected);if(c)act(c,'duplicate');return;}
 if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();if(selectedSection){deleteSelectedSection();return;}if(edgeSelected){commit(b=>({...b,edges:b.edges.filter(x=>x.id!==edgeSelected)}));setEdgeSelected(null);}else if(multi.length){removeSelection();}else if(selected){const c=boardRef.current.cards.find(c=>c.id===selected);if(c)act(c,'remove');}}
 const tool=canvasToolShortcut(e,editableTarget(e.target));if(tool){e.preventDefault();if(tool==='section')toggleSectionTool();else{setSectionTool(false);createCard(undefined,'text');}return;}
 if(e.key==='Enter'&&selected){e.preventDefault();const c=boardRef.current.cards.find(c=>c.id===selected);if(c?.kind==='pdf'||c?.kind==='video'||c?.kind==='image'||c?.kind==='database')act(c,'read');else setEditing(selected);}if(!mod&&e.key.toLowerCase()==='n'){e.preventDefault();createCard();}if(!mod&&e.key==='?')setHelpOpen(true);
 if(e.key==='+'||e.key==='='){e.preventDefault();zoom(CANVAS_ZOOM_STEP);}if(e.key==='-'){e.preventDefault();zoom(1/CANVAS_ZOOM_STEP);}if(e.key==='0'){e.preventDefault();fit();}
 if((selected||multi.length>1)&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();const ids=new Set(multi.length>1?multi:selected?[selected]:[]),d=e.shiftKey?20:4,dx=e.key==='ArrowRight'?d:e.key==='ArrowLeft'?-d:0,dy=e.key==='ArrowDown'?d:e.key==='ArrowUp'?-d:0;commit(b=>({...b,cards:b.cards.map(c=>ids.has(c.id)?{...c,x:c.x+dx,y:c.y+dy}:c)}));}
 };const up=(e:KeyboardEvent)=>{if(e.code==='Space'){spaceRef.current=false;setSpace(false);}};const blur=()=>{cancelCanvasResize();spaceRef.current=false;setSpace(false);gesture.current=null;setDragging(false);setWire(null);};window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);return ()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);};});
 const api=useRef({board,createCard,focusCard});api.current={board,createCard,focusCard};
 useEffect(()=>{type Tool={name:string;title:string;description:string;inputSchema:object;annotations:{readOnlyHint:boolean;untrustedContentHint:boolean};execute:(input:unknown)=>unknown};const ctx=(document as Document&{modelContext?:{registerTool:(t:Tool,o:{signal:AbortSignal})=>void|Promise<void>}}).modelContext;if(!ctx)return;const lifecycle=new AbortController();const register=(t:Tool)=>{try{Promise.resolve(ctx.registerTool(t,{signal:lifecycle.signal})).catch(()=>{});}catch{}};
 register({name:'read_whiteboard',title:'Read whiteboard',description:'Read cards and connections on the current Lumior whiteboard.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true,untrustedContentHint:true},execute:()=>clone(api.current.board)});
 register({name:'create_note',title:'Create note',description:'Create a note card on the current Lumior whiteboard. Changes are saved in this browser.',inputSchema:{type:'object',properties:{title:{type:'string',minLength:1,maxLength:200},body:{type:'string',maxLength:20000}},required:['title','body'],additionalProperties:false},annotations:{readOnlyHint:false,untrustedContentHint:true},execute:(input)=>{const v=input as {title?:unknown;body?:unknown};if(!v||typeof v.title!=='string'||!v.title.trim()||v.title.length>200||typeof v.body!=='string'||v.body.length>20000)throw new Error('Provide a title (1–200 characters) and body (up to 20,000 characters).');let id='';flushSync(()=>{id=api.current.createCard(undefined,'note',{title:v.title as string,body:v.body as string});});return{id,title:v.title};}});
 return()=>lifecycle.abort();},[]);
 const path=(from:Card,to:Point|Card)=>connectionGeometry(from,to,sizes).path;
 const edgeLayouts=useMemo(()=>{const cards=new Map(board.cards.map(card=>[card.id,card]));return board.edges.flatMap(edge=>{const from=cards.get(edge.from),to=cards.get(edge.to);return from&&to?[{edge,from,to,geometry:connectionGeometry(from,to,sizes)}]:[];});},[board.cards,board.edges,sizes]);
 const externalSourceCards=useMemo(()=>{const sources=new Map<string,Card>();for(const item of savedBoards.current){for(const card of (item.id===board.id?board.cards:item.cards)){const excerpt=card.pdfExcerpt;if(excerpt&&!sources.has(excerpt.sourceId))sources.set(excerpt.sourceId,{id:excerpt.sourceId,title:excerpt.sourceTitle,kind:'pdf',body:'',pdf:excerpt.pdf,x:0,y:0,width:360});}}if(externalPdf)sources.set(externalPdf.id,externalPdf);return [...sources.values()];},[board,boardList,externalPdf]);
 const filtered=useMemo(()=>{if(!searchOpen)return [];const term=query.toLowerCase();return board.cards.map(card=>isDatabaseCard(card)?{...card,title:databases.find(database=>database.id===card.databaseRef?.databaseId)?.title||card.title}:card).filter(card=>(card.title+' '+card.body).toLowerCase().includes(term));},[board.cards,databases,query,searchOpen]);const reading=board.cards.find(c=>c.id===readId)||externalSourceCards.find(c=>c.id===readId);const expandedMedia=reading?.kind==='video'||reading?.kind==='pdf';const expandedNote=reading?.kind==='note'||reading?.kind==='text'||!!reading?.pdfExcerpt;const expandedReading=expandedMedia||expandedNote;const pinnedCard=board.cards.find(c=>c.id===pinnedId)||(externalPdf?.id===pinnedId?externalPdf:undefined);
 const pdfPrewarmSelection=useMemo(()=>multi.length?multi:selected?[selected]:[],[multi,selected]);
 usePdfPrewarmIntent(board.cards,pdfPrewarmSelection,storageReady&&activePage==='canvas'&&!reading&&!showBoards&&!libraryMode);
 const toggleFlashlight=()=>{if(flashlightOn){closeFlashlight();return;}(document.activeElement as HTMLElement)?.blur();setEditing(null);setSelected(null);setMulti([]);setEdgeSelected(null);setConnecting(null);setWire(null);setConnectionMenu(null);setSectionTool(false);setSectionDraft(null);setSectionEdit(null);setSectionColorPicker(null);gesture.current=null;setDragging(false);setFlashlightOn(true);};
 const flashlightAvailable=activePage==='canvas'&&!atlasOpen&&!reading&&!showBoards&&libraryMode!=='page'&&!settingsOpen&&!searchOpen&&!globalSearchOpen&&!helpOpen&&!recycleOpen&&!uploadOpen&&!pendingPaste;
 const switchBoard=(id:string,options:{keepAtlas?:boolean}={})=>{
  const next=savedBoards.current.find(item=>item.id===id);if(!next)return;
  if(id===boardRef.current.id&&!options.keepAtlas){selectTab(id);return;}
  settleCanvasNavigation();rememberCurrentTab();
  savedBoards.current=savedBoards.current.map(item=>item.id===boardRef.current.id?boardRef.current:item);
  setEdgeSelected(null);setSelectedSection(null);noteMotion.clear();if(!options.keepAtlas)navigate('canvas');
  setFlashlightOn(false);setRenameNewBoardId(null);setSectionColorPicker(null);setSectionTool(false);setSectionEdit(null);setShowBoards(false);setLibraryMode(null);
  boardRef.current=next;setBoard(next);setSelected(null);setMulti([]);setEditing(null);
  if(!options.keepAtlas)restoreTabView(next);else{setReadId(null);setTranslationId(null);setPinnedId(null);setCitation(null);setAiMode('closed');}
  history.current=[];future.current=[];setHistoryState({undo:0,redo:0});setOpenMobile(false);
 };

 const newBoard=()=>{const name=nextUntitled([...libraryBoards,...deletedBoards.map(entry=>entry.board)],untitledIndex.current);untitledIndex.current=name.index+1;const now=new Date().toISOString();const next:Board={id:crypto.randomUUID(),title:name.title,cards:[],edges:[],createdAt:now,updatedAt:now};savedBoards.current=[...libraryBoards,next];changeWorkspaceFiles(moveWorkspaceEntry(syncWorkspaceFiles(workspaceFilesRef.current,savedBoards.current),boardEntryId(next.id),workspaceFilesRef.current?.navigation?.selectedFolderId??null));setBoardList(savedBoards.current.map(({id,title,pinnedAt})=>({id,title,pinnedAt})));switchBoard(next.id);setRenameNewBoardId(next.id);};
 const renameBoard=(id:string,title:string)=>{const updatedAt=new Date().toISOString();savedBoards.current=libraryBoards.map(b=>b.id===id?{...b,title,updatedAt}:b);if(boardRef.current.id===id){boardRef.current={...boardRef.current,title,updatedAt};setBoard(boardRef.current);}setBoardList(savedBoards.current.map(({id,title,pinnedAt})=>({id,title,pinnedAt})));};
 const pinBoard=(id:string,pinned:boolean)=>{const now=Date.now();changeWorkspaceFiles(setWorkspaceEntryPinned(syncWorkspaceFiles(workspaceFilesRef.current,savedBoards.current),boardEntryId(id),pinned,now));savedBoards.current=libraryBoards.map(b=>b.id===id?setBoardPinned(b,pinned,now):b);if(boardRef.current.id===id){boardRef.current=setBoardPinned(boardRef.current,pinned,now);setBoard(boardRef.current);history.current=history.current.map(b=>setBoardPinned(b,pinned,now));future.current=future.current.map(b=>setBoardPinned(b,pinned,now));}setBoardList(savedBoards.current.map(({id,title,pinnedAt})=>({id,title,pinnedAt})));};
 const duplicateBoard=(id:string)=>{const source=libraryBoards.find(b=>b.id===id);if(!source)return;const copied=clone(source),ids=new Map(copied.cards.map(c=>[c.id,crypto.randomUUID()]));copied.id=crypto.randomUUID();copied.createdAt=new Date().toISOString();copied.updatedAt=copied.createdAt;copied.thesis=copyBoardThesis(source,ids);delete copied.pinnedAt;copied.title+=' — Copy';copied.cards=copied.cards.map(c=>({...c,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),creationDateSource:'actual' as const,id:ids.get(c.id)!,sharedId:undefined,obsidianSource:undefined,sourceContentId:c.sourceContentId?(ids.get(c.sourceContentId)||ids.get(source.cards.find(item=>cardIdentity(item)===c.sourceContentId)?.id||'')||c.sourceContentId):undefined,pdfExcerpt:c.pdfExcerpt?{...c.pdfExcerpt,readingNote:undefined,independent:true,sourceId:ids.get(c.pdfExcerpt.sourceId)||c.pdfExcerpt.sourceId}:undefined}));if(copied.thesis)copied.cards=copied.cards.map(c=>({...c,body:remapThesisValue(c.body,ids),blocks:remapThesisValue(c.blocks,ids)}));copied.edges=copied.edges.map(e=>({...e,id:crypto.randomUUID(),from:ids.get(e.from)!,to:ids.get(e.to)!}));copied.sections=copied.sections?.map(v=>({...v,id:crypto.randomUUID()}));savedBoards.current=[...libraryBoards,copied];setBoardList(savedBoards.current.map(({id,title,pinnedAt})=>({id,title,pinnedAt})));flash(t("Duplicated as an independent whiteboard", "已复制为独立画板"));};
 const deleteBoard=(id:string)=>{const source=libraryBoards.find(b=>b.id===id);if(!source)return;setDeletedBoards(v=>[...v.filter(entry=>entry.board.id!==id),recycleBoard(clone(source))]);savedBoards.current=libraryBoards.filter(b=>b.id!==id);setBoardList(savedBoards.current.map(({id,title,pinnedAt})=>({id,title,pinnedAt})));if(boardRef.current.id===id){const next=savedBoards.current[0];if(next){switchBoard(next.id);if(showBoards)setShowBoards(true);}else{settleCanvasNavigation();noteMotion.clear();boardRef.current={id:'empty-workspace',title:'Untitled',cards:[],edges:[]};setBoard(boardRef.current);setShowBoards(true);setReadId(null);setPinnedId(null);setCitation(null);setAiMode('closed');setEditing(null);setSelected(null);setMulti([]);history.current=[];future.current=[];setHistoryState({undo:0,redo:0});}}tabViews.prune(savedBoards.current.map(item=>item.id));flash(t("Whiteboard moved to trash", "画板已移入回收站"));};
 const restoreBoard=(id:string)=>{const entry=deletedBoards.find(item=>item.board.id===id);if(!entry)return;if(entry.expiresAt<=Date.now()){setDeletedBoards(v=>pruneDeletedBoards(v));flash(t("This whiteboard has passed its trash retention period", "这张画板已超过回收站保留期限"));return;}if(!libraryBoards.some(item=>item.id===id)){savedBoards.current=[...libraryBoards,entry.board];setBoardList(savedBoards.current.map(({id,title,pinnedAt})=>({id,title,pinnedAt})));if(boardRef.current.id==='empty-workspace')switchBoard(id);}setDeletedBoards(v=>v.filter(item=>item.board.id!==id));flash(t("Whiteboard restored", "画板已恢复"));};
 useEffect(()=>{if(!sectionColorPicker)return;const dismiss=(e:globalThis.PointerEvent)=>{if(!(e.target instanceof Element)||!e.target.closest(`[data-section-id="${sectionColorPicker}"] .section-title`))setSectionColorPicker(null);};document.addEventListener('pointerdown',dismiss);return()=>document.removeEventListener('pointerdown',dismiss);},[sectionColorPicker]);
 const finishSectionName=()=>{if(sectionEdit&&sectionName.trim())commit(b=>({...b,sections:b.sections?.map(s=>s.id===sectionEdit?{...s,title:sectionName.trim()}:s)}));setSectionEdit(null);};
 const selectSection=(id:string)=>{setSelected(null);setMulti([]);setEdgeSelected(null);setEditing(null);setSelectedSection(id);};
 const startSectionResize=(e:RPointer,id:string,edge:SectionResizeEdge)=>{if(e.button!==0||sectionEdit===id)return;startGesture(e,'section-resize');if(gesture.current?.type==='section-resize'){selectSection(id);setSectionColorPicker(null);gesture.current.sectionId=id;gesture.current.resizeEdge=edge;(e.currentTarget as HTMLElement).focus({preventScroll:true});}};
 const toggleSectionTool=()=>{setSectionTool(value=>!value);setEditing(null);setSelected(null);setMulti([]);setConnecting(null);setWire(null);setSelectedSection(null);};
 const startSectionMove=(e:RPointer,id:string)=>{if(e.button!==0||sectionEdit===id)return;const section=boardRef.current.sections?.find(s=>s.id===id);if(!section)return;startGesture(e,'section-move');if(gesture.current?.type==='section-move'){selectSection(id);gesture.current.sectionId=id;gesture.current.ids=containedCards(section,boardRef.current.cards,sizes);e.currentTarget.closest<HTMLElement>('[data-section-id]')?.querySelector<HTMLElement>('.section-title>button')?.focus({preventScroll:true});}};
 const atlasBoards=useMemo(()=>savedBoards.current.map(b=>b.id===board.id?board:b),[board,boardList]);
 const libraryBoards=atlasBoards;
 // Only committed board snapshots update content. Pointer geometry stays local.
 const registryBoards=useMemo(()=>savedBoards.current,[board,boardList]);
 const pdfNoteRegistry=useMemo(()=>reconcileWorkspacePdfNotes(syncWorkspaceFiles(workspaceFilesRef.current??workspaceFilesState,registryBoards),registryBoards,pdfMarks),[workspaceFilesState,registryBoards,pdfMarks]);
 const workspaceFiles=pdfNoteRegistry.files;
 workspaceFilesRef.current=workspaceFiles;
 useLayoutEffect(()=>registerStoredDocumentCards(workspaceFiles.contents.map(content=>content.card)),[workspaceFiles.contents]);
 const informationBoards=useMemo(()=>[...libraryBoards,workspaceSidebarBoard(workspaceFiles.contents,t('Home','首页'))],[libraryBoards,workspaceFiles.contents,language]);
 const informationEntries=useMemo(()=>resolveInformationSidebarEntries(informationRefs,[...informationBoards,{id:'external-pdf-sources',title:'PDF',cards:externalSourceCards,edges:[]}]).map(entry=>entry.key===informationFocus?.key?{...entry,focusRequest:informationFocus.request,focusMark:entry.card.id===pinnedId&&entry.card.pdf?.url===pdfFocusUrl.current?pdfFocus:undefined}:entry),[informationRefs,informationBoards,externalSourceCards,informationFocus,pinnedId,pdfFocus]);
 useEffect(()=>{if(!storageReady)return;try{localStorage.setItem(informationSidebarStorageKey,JSON.stringify(informationRefs));localStorage.setItem('lumior-information-sidebar-open-v1',String(informationOpen));}catch{}},[informationRefs,informationOpen,storageReady]);
 const [referenceCache]=useState(()=>createCanvasCardReferenceCache());
 const cardReferences=useMemo(()=>referenceCache(atlasBoards),[referenceCache,atlasBoards]);
 snapshotRef.current={version:1,boards:libraryBoards,deletedBoards,activeId:board.id,nextUntitledIndex:untitledIndex.current,pdfMarks,seedRetirementVersion:seedRetirementVersion.current,databases,activeDatabaseId:activeDatabaseId??undefined,files:workspaceFiles};
 const applySnapshot=(snapshot:WorkspaceSnapshot)=>{setContentReturnBoard(null);workspaceFilesRef.current=snapshot.files;setWorkspaceFilesState(snapshot.files);setDatabases(snapshot.databases||[]);setActiveDatabaseId(snapshot.activeDatabaseId||snapshot.databases?.[0]?.id||null);settleCanvasNavigation();tabViews.clear();setReadingSessionReset(value=>value+1);setTranslationId(null);setExternalPdf(null);setEdgeSelected(null);setSelectedSection(null);seedRetirementVersion.current=snapshot.seedRetirementVersion;noteMotion.clear();const stored={...snapshot,boards:snapshot.boards.map(b=>dateLegacyBoard(realignDemoBoard(normalizeVideoBoard(preferYoutubeHike(b))))),deletedBoards:snapshot.deletedBoards.map(entry=>({...entry,board:dateLegacyBoard(realignDemoBoard(normalizeVideoBoard(preferYoutubeHike(entry.board))))}))};savedBoards.current=stored.boards;setBoardList(stored.boards.map(({id,title,pinnedAt})=>({id,title,pinnedAt})));setDeletedBoards(stored.deletedBoards);untitledIndex.current=stored.nextUntitledIndex;setPdfMarks(stored.pdfMarks||{});const active=stored.boards.find(b=>b.id===stored.activeId)||{id:'empty-workspace',title:'Untitled',cards:[],edges:[]};boardRef.current=active;setBoard(active);setShowBoards(true);setSelected(null);setMulti([]);setEditing(null);setReadId(null);setPinnedId(null);history.current=[];future.current=[];setHistoryState({undo:0,redo:0});scheduleBoardView(()=>fit());};
 useEffect(()=>{let cancelled=false;void repository.load().then(({snapshot,missingFiles})=>{if(cancelled)return;if(snapshot)applySnapshot(snapshot);navigate('daily');try{setInformationRefs(readInformationSidebarReferences(localStorage.getItem(informationSidebarStorageKey)));setInformationOpen(localStorage.getItem('lumior-information-sidebar-open-v1')==='true');}catch{}setStorageReady(true);setSaveStatus('saved');if(missingFiles)flash(t("{count} attachments could not be read. Cards are preserved; select the original files again.","有 {count} 个附件无法读取，已保留卡片，请重新选择原文件。",{count:missingFiles}));}).catch(error=>{if(cancelled)return;setSaveError((error as Error).message);setSaveStatus('error');});return()=>{cancelled=true;void repository.releaseAccess().catch(()=>{});};},[repository]);
 useEffect(()=>{if(!storageReady)return;void readObsidianImportStage().then(stage=>{if(stage&&!workspaceFilesRef.current?.contents.some(content=>content.card.obsidianSource?.libraryId===stage.plan.libraryId))flash(t('An Obsidian import is unfinished. Select the same folder again to continue.','上次 Obsidian 导入尚未完成，重新选择同一文件夹即可继续。'));}).catch(()=>{});},[storageReady]);
 const captureWorkspace=()=>{const boards=savedBoards.current.map(item=>item.id===boardRef.current.id?boardRef.current:item);const files=syncWorkspaceFiles(workspaceFilesRef.current,boards);if(files!==workspaceFilesRef.current)changeWorkspaceFiles(files);savedBoards.current=boards;snapshotRef.current={...snapshotRef.current!,boards,files};return snapshotRef.current;};
 const saveWorkspace=async()=>{if(!snapshotRef.current)return;await flushStoredDocuments();const snapshot=captureWorkspace();const sequence=++saveSequence.current;setSaveStatus('saving');try{await repository.save(snapshot);if(sequence===saveSequence.current){setSaveStatus('saved');setSaveError('');}}catch(error){setSaveError((error as Error).message);setSaveStatus('error');if(!storageWarning.current){storageWarning.current=true;flash(t("Local save failed. Open Settings to export a backup.", "本地保存失败，请打开设置导出备份。"));}throw error;}};
 useEffect(()=>{if(!storageReady)return;return getDesktopBridge()?.onQuickNote?.(async note=>{if(!snapshotRef.current)throw new Error('Workspace is not ready.');const prepared=await prepareDesktopQuickNote(note,writeStoredFiles);changeWorkspaceFiles(addDesktopQuickNote(syncWorkspaceFiles(workspaceFilesRef.current,savedBoards.current),prepared));await saveWorkspace();await repository.settle();});},[storageReady,repository]);
 useEffect(()=>{if(!storageReady)return;const timer=setTimeout(()=>{void saveWorkspace().catch(()=>{});},200);return()=>clearTimeout(timer);},[board,boardList,deletedBoards,pdfMarks,workspaceFiles,storageReady]);
 useEffect(()=>{if(!storageReady)return;const flush=()=>{const active=document.activeElement;if(active instanceof HTMLElement&&active.closest('.database-page, .database-record-dialog, .database-cell-popover'))flushSync(()=>active.blur());void saveWorkspace().catch(()=>{});};const hidden=()=>{if(document.visibilityState==='hidden')flush();};window.addEventListener('pagehide',flush);document.addEventListener('visibilitychange',hidden);return()=>{window.removeEventListener('pagehide',flush);document.removeEventListener('visibilitychange',hidden);};},[storageReady]);
 useEffect(()=>{if(!storageReady)return;return getDesktopBridge()?.onBeforeClose?.(async()=>{const active=document.activeElement;if(active instanceof HTMLElement&&active.closest('.database-page, .database-record-dialog, .database-cell-popover'))flushSync(()=>active.blur());if(fileImportControllers.current.size){const message=t('Files are still importing. Wait until they finish before closing Lumior.','文件仍在导入，请完成后再关闭 Lumior。');flash(message);throw new Error(message);}await settleAiHistoryWrites();await saveWorkspace();await repository.settle();});},[storageReady,repository]);
 // Database cells commit at blur/Enter; start the durable write immediately.
 useEffect(()=>{if(storageReady)void saveWorkspace().catch(()=>{});},[databases,activeDatabaseId,storageReady]);
 const exportBackup=async(progress:(message:string)=>void)=>{if(fileImportControllers.current.size||documentImporting)throw new Error(t('Files are still importing. Wait before exporting a backup.','文件仍在导入，请完成后再导出备份。'));await saveWorkspace();const portable=await captureDesktopPortableBackup();const snapshot=captureWorkspace();await repository.settle().catch(()=>{});return createWorkspaceBackup(snapshot,{getFile:readStoredFile,fetch:url=>fetch(url)},progress,portable);};
 const exportDirectoryBackup=async(directory:BackupDirectoryHandle,progress:(message:string)=>void)=>{if(fileImportControllers.current.size||documentImporting)throw new Error(t('Wait for imports to finish.','请等待导入完成。'));await saveWorkspace();await createWorkspaceDirectoryBackup(captureWorkspace(),{getFile:readStoredFile,fetch:url=>fetch(url)},directory,{progress,portable:await captureDesktopPortableBackup()});};
 const storageProtection=()=>({snapshot:snapshotRef.current!,history:[...history.current,...future.current,externalPdf,pendingPaste]});
 const loadStorage=async()=>{await saveWorkspace();return repository.storageReport(storageProtection());};
 const cleanStorage=async(ids:string[])=>{if(fileImportControllers.current.size||documentImporting)throw new Error(t("Attachments are still importing. Wait before cleaning up.", "附件仍在导入，请完成后再清理。"));await saveWorkspace();return repository.cleanupFiles(ids,storageProtection);};
 const locateStoredFile=(boardId:string,cardId:string)=>{setSettingsOpen(false);if(boardId!==boardRef.current.id)switchBoard(boardId);else{setShowBoards(false);setLibraryMode(null);}const card=boardRef.current.cards.find(item=>item.id===cardId);if(card)scheduleBoardView(()=>{setReadId(null);setTranslationId(null);focusCard(card);});};
 const restoreBackup=async(backup:PreparedBackup|PreparedDirectoryBackup)=>{
  if(fileImportControllers.current.size||documentImporting)throw new Error(t('Files are still importing. Wait before restoring a backup.','文件仍在导入，请完成后再恢复备份。'));
  await saveWorkspace();
  const portable=backup.portable===undefined?undefined:readDesktopPortableBackup(backup.portable);
  const replacements=new Map<string,string>();
  const fileIds=Array.isArray(backup.files)?backup.files.map(file=>file.id):(backup as PreparedDirectoryBackup).fileIds;
  for(const id of fileIds)replacements.set(fileReferencePrefix+id,fileReferencePrefix+crypto.randomUUID());
  const identities=new Map<string,string>();
  const restored=remapBackupAttachments(backup.snapshot,replacements);
  mergeRestoredWorkspace(createInitialWorkspace(),restored,identities);
  const histories=portable?remapPortableHistories(portable,identities,replacements):[];
  const remapFile=createStoredDocumentFileRemapper(backup.snapshot,identities,replacements);
  const deferredFileIds=new Set<string>();const collectDeferred=(value:unknown):void=>{if(!value||typeof value!=='object')return;if('storedDocument'in value&&value.storedDocument&&typeof value.storedDocument==='object'){const ref=value.storedDocument as {source?:string;document?:string};for(const url of [ref.source,ref.document])if(url?.startsWith(fileReferencePrefix))deferredFileIds.add(url.slice(fileReferencePrefix.length));}Object.values(value).forEach(collectDeferred);};collectDeferred(backup.snapshot);
  const incoming=Array.isArray(backup.files)?backup.files:backup.files();
  for await(const original of incoming){const file=await remapFile(original);const next={...file,id:replacements.get(fileReferencePrefix+file.id)!.slice(fileReferencePrefix.length)};await writeStoredFiles([next]);if(!deferredFileIds.has(original.id))fileUrl(next);}
  await importAiHistories(histories);
  let merged:WorkspaceSnapshot;
  try{await flushStoredDocuments();merged=mergeRestoredWorkspace(captureWorkspace(),restored,identities);await repository.save(resolveWorkspace(merged));}
  catch(error){await removeImportedAiHistories(histories.map(history=>history.boardId)).catch(()=>{});throw error;}
  const resolved=resolveWorkspace(merged);
  snapshotRef.current=resolved;
  applySnapshot(resolved);
  if(portable)applyPortablePreferences(portable.preferences);
  setSaveStatus('saved');
  flash(t("Backup restored as new files, folders, whiteboards and databases", "备份已恢复为新的文件、文件夹、画板和多维表"));
 };
 useEffect(()=>{if(!storageReady)return;const purge=()=>{setDeletedBoards(previous=>{const next=pruneDeletedBoards(previous);return next.length===previous.length?previous:next;});const current=workspaceFilesRef.current;if(current){const next=pruneRecycledContents(current);if(next!==current)changeWorkspaceFiles(next);}};const timer=setInterval(purge,60000);window.addEventListener('focus',purge);document.addEventListener('visibilitychange',purge);return()=>{clearInterval(timer);window.removeEventListener('focus',purge);document.removeEventListener('visibilitychange',purge);};},[storageReady]);

 const selectTab=(id:string)=>{if(id==='workspace:daily'){openWorkspacePage('daily');return;}if(id==='workspace:home'){openWorkspacePage('boards');return;}if(id.startsWith('content:')){openContent(id.slice(8),null);return;}if(id.startsWith('database:')){const databaseId=id.slice(9);if(databases.some(database=>database.id===databaseId)){setActiveDatabaseId(databaseId);openWorkspacePage(id);}return;}setContentReturnBoard(null);changeWorkspaceFiles(markWorkspaceEntryOpened(syncWorkspaceFiles(workspaceFilesRef.current,savedBoards.current),boardEntryId(id)));if(id===boardRef.current.id){if(activePage!=='canvas'){settleCanvasNavigation();navigate('canvas');restoreTabView(boardRef.current);}setOpenMobile(false);return;}switchBoard(id);};
 const selectedDatabase=databases.find(database=>activePage==='database:'+database.id);
 const openDatabase=(id:string)=>{setActiveDatabaseId(id);openWorkspacePage('database:'+id);};
 const openDatabases=()=>{const id=databases.some(database=>database.id===activeDatabaseId)?activeDatabaseId:databases[0]?.id; if(id)openDatabase(id);else openWorkspacePage('databases'); if(isMobile)setOpenMobile(true);else setOpen(true);};
 const newDatabase=()=>{const base=t('Untitled database','未命名多维表');let title=base,index=2;while(databases.some(database=>database.title===title))title=base+' '+index++;const next=createDatabase(title,language);setDatabases(current=>[next,...current]);setRenameDatabaseId(next.id);openDatabase(next.id);};
 const renameDatabase=(id:string,title:string)=>{if(title.trim())updateDatabase(id,current=>({...current,title:title.trim().slice(0,200),updatedAt:new Date().toISOString()}));};
 const duplicateDatabase=(id:string)=>{const source=databases.find(database=>database.id===id);if(!source)return;const copy=copyDatabase(source,source.title+t(' — Copy',' — 副本'));setDatabases(current=>[copy,...current]);openDatabase(copy.id);};
 const pinDatabase=(id:string,pinned:boolean)=>updateDatabase(id,current=>{if(pinned)return{...current,pinnedAt:Date.now()};const {pinnedAt:_pinned,...rest}=current;return rest;});
 const confirmDeleteDatabase=()=>{const remaining=databases.filter(database=>database.id!==deleteDatabaseId);setDatabases(remaining);if(activeDatabaseId===deleteDatabaseId)setActiveDatabaseId(remaining[0]?.id||null);if(activePage==='database:'+deleteDatabaseId){if(remaining[0])openDatabase(remaining[0].id);else openWorkspacePage('databases');}setDeleteDatabaseId(null);};

 const installFileBoards=(next:Board[])=>{next=next.map(item=>{const before=savedBoards.current.find(b=>b.id===item.id);return before?reconcileThesisEdits(before,item):item;});savedBoards.current=next;const active=next.find(item=>item.id===boardRef.current.id);if(active&&active!==boardRef.current){boardRef.current=active;setBoard(active);}setBoardList(next.map(({id,title,pinnedAt})=>({id,title,pinnedAt})));if(snapshotRef.current)snapshotRef.current={...snapshotRef.current,boards:next};};
 useEffect(()=>{if(pdfNoteRegistry.boards!==registryBoards)installFileBoards([...pdfNoteRegistry.boards]);},[pdfNoteRegistry.boards,registryBoards]);
 const patchFileContent=(id:string,patch:Partial<Card>)=>{const current=syncWorkspaceFiles(workspaceFilesRef.current,savedBoards.current);const result=patchWorkspaceContent(current,savedBoards.current,id,patch);if(patch.bibliography!==undefined){const source=current.contents.find(item=>item.id===id)?.card;if(source){history.current=history.current.map(item=>rebaseBibliographyMetadata(item,source,patch));future.current=future.current.map(item=>rebaseBibliographyMetadata(item,source,patch));}}changeWorkspaceFiles(result.files);installFileBoards(result.boards);};
 usePdfBibliography({contents:workspaceFiles.contents,ready:storageReady,onResult:(id,file,result)=>{const current=workspaceFilesRef.current?.contents.find(item=>item.id===id);if(current?.card.kind!=='pdf'||current.card.pdf?.url!==file.url||current.card.pdf?.size!==file.size||current.card.bibliography?.status!=='pending')return;patchFileContent(id,automaticBibliographyPatch(current.card,result));}});
 const openFileEntry=(id:string)=>{const current=syncWorkspaceFiles(workspaceFilesRef.current,savedBoards.current);const entry=current.entries.find(item=>item.id===id);if(!entry)return;changeWorkspaceFiles(markWorkspaceEntryOpened(current,id));if(entry.kind==='board')selectTab(entry.boardId!);else openContent(entry.contentId!,null);};
 const newDailyNote=(position:Point)=>{
  const id=crypto.randomUUID(),now=Date.now(),timestamp=new Date(now).toISOString();
  const card:Card={id,kind:'note',contentRole:'notePage',title:'Untitled',body:'',x:0,y:0,width:360,createdAt:timestamp,updatedAt:timestamp,creationDateSource:'actual'};
  const next=markDailyCapture(addWorkspaceContent(syncWorkspaceFiles(workspaceFilesRef.current,savedBoards.current),card,null,'notePage',now),id,'daily',now);
  changeWorkspaceFiles(positionDailyCapture(next,id,position));
  return id;
 };
 const addDailyVideo=(card:ImportedCard,position:Point)=>{
  const now=Date.now(),id=crypto.randomUUID(),timestamp=new Date(now).toISOString();
  const item:Card={...card,id,x:0,y:0,width:360,height:card.kind==='note'?undefined:270,createdAt:timestamp,updatedAt:timestamp,creationDateSource:'actual' as const};
  const next=markDailyCapture(addWorkspaceContent(syncWorkspaceFiles(workspaceFilesRef.current,savedBoards.current),item,null,card.kind==='note'?'notePage':'video',now),id,'daily',now);
  changeWorkspaceFiles(positionDailyCapture(next,id,position));
 };
 const saveDailyAnswer=(title:string,body:string,blocks?:Card['blocks'],position?:Point)=>{
  const id=crypto.randomUUID(),now=Date.now(),timestamp=new Date(now).toISOString();
  const card:Card={id,kind:'note',contentRole:'notePage',title:title||t('Conversation note','对话笔记'),body,blocks,x:0,y:0,width:360,createdAt:timestamp,updatedAt:timestamp,creationDateSource:'actual'};
  const next=markDailyCapture(addWorkspaceContent(syncWorkspaceFiles(workspaceFilesRef.current,savedBoards.current),card,null,'notePage',now),id,'assistant',now);
  changeWorkspaceFiles(position?positionDailyCapture(next,id,position):next);
 };
 const newNotePage=(folderId:string|null)=>{const id=crypto.randomUUID(),now=new Date().toISOString();const card:Card={id,kind:'note',contentRole:'notePage',title:t('Untitled note','未命名笔记'),body:'',width:360,x:0,y:0,createdAt:now,updatedAt:now,creationDateSource:'actual'};changeWorkspaceFiles(addWorkspaceContent(syncWorkspaceFiles(workspaceFilesRef.current,savedBoards.current),card,folderId,'notePage'));openContent(id,null);};
 const newSummary=(sourceId:string)=>{const current=syncWorkspaceFiles(workspaceFilesRef.current,savedBoards.current),source=current.contents.find(item=>item.id===sourceId);if(!source)return;const id=crypto.randomUUID(),now=new Date().toISOString();const card:Card={id,kind:'note',contentRole:'summary',sourceContentId:sourceId,title:t('Summary · {title}','摘要 · {title}',{title:source.card.title}),body:'',width:360,x:0,y:0,createdAt:now,updatedAt:now,creationDateSource:'actual'};const folderId=current.entries.find(entry=>entry.contentId===sourceId)?.folderId??null;changeWorkspaceFiles(addWorkspaceContent(current,card,folderId,'summary'));openContent(id);};
 const addTranslationFile=async(imported:ImportedCard,sourceId:string)=>{
  const current=syncWorkspaceFiles(workspaceFilesRef.current,savedBoards.current);
  if(!current.contents.some(item=>item.id===sourceId))throw new Error(t('The original PDF was removed. Restore it before saving the translation.','原 PDF 已移除，请恢复后再保存译文。'));
  const id=crypto.randomUUID(),now=new Date().toISOString();
  const card:Card={...imported,id,x:0,y:0,width:360,createdAt:now,updatedAt:now,creationDateSource:'actual',contentRole:'literature'};
  const folderId=current.entries.find(entry=>entry.contentId===sourceId)?.folderId??null;
  changeWorkspaceFiles(addWorkspaceContent(current,card,folderId,'literature'));
  await saveWorkspace();
  flash(t('Translation saved as a new PDF file','译文已保存为新的 PDF 文件'));
 };
 const referenceFile=(id:string,targetBoardId:string)=>{const current=syncWorkspaceFiles(workspaceFilesRef.current,savedBoards.current),content=current.contents.find(item=>item.id===id),target=savedBoards.current.find(item=>item.id===targetBoardId);if(!content||!target)return;const point=target.id===boardRef.current.id?toWorld(center(),readView()):{x:80,y:80};const added=libraryInstance(content.card,{x:point.x,y:point.y},true,crypto.randomUUID());const next=savedBoards.current.map(item=>item.id===target.id?{...item,cards:[...item.cards,added],updatedAt:new Date().toISOString()}:item);installFileBoards(next);changeWorkspaceFiles(organizeDailyCapture(syncWorkspaceFiles(current,next),id));flash(t('Reference added to whiteboard','已将引用添加到画板'));};
 const recycleFileContents=(ids:string[])=>{
  if(!ids.length)return;
  const identities=new Set(ids),recycled=snapshotRef.current?.deletedBoards??deletedBoards;
  const sources=[...savedBoards.current,...recycled.map(item=>item.board)];
  const activeIds=new Set(savedBoards.current.map(item=>item.id));
  const current=syncWorkspaceFiles(workspaceFilesRef.current,savedBoards.current);
  let result;
  try{result=recycleWorkspaceContents(current,sources,ids);}catch{flash(t('Could not move these cards to trash. No content was changed.','暂时无法移入回收站，内容未改变。'));return;}
  const removedIds=new Set([...ids,...current.contents.filter(item=>identities.has(item.id)).map(item=>item.card.id),...sources.flatMap(item=>item.cards.filter(card=>identities.has(cardIdentity(card))).map(card=>card.id))]);
  result.boards=result.boards.map(item=>{const before=sources.find(b=>b.id===item.id);return before?reconcileThesisEdits(before,item):item;});
  changeWorkspaceFiles(result.files);installFileBoards(result.boards.filter(item=>activeIds.has(item.id)));
  // Unrelated undo/redo must not resurrect a file that is still in the trash.
  const removeFromHistory=(item:Board)=>removeCards(item,item.cards.filter(card=>identities.has(cardIdentity(card))).map(card=>card.id));
  history.current=history.current.map(removeFromHistory);future.current=future.current.map(removeFromHistory);
  setPendingPaste(previous=>previous&&identities.has(cardIdentity(previous.card))?null:previous);
  if(selected&&removedIds.has(selected))setSelected(null);
  setMulti(previous=>previous.filter(id=>!removedIds.has(id)));
  setEditing(previous=>previous&&removedIds.has(previous)?null:previous);
  if(pinnedId&&removedIds.has(pinnedId))setPinnedIdState(null);
  if(readId&&removedIds.has(readId))setReadId(null);
  if(translationId&&removedIds.has(translationId))setTranslationId(null);
  if(citation?.cardId&&removedIds.has(citation.cardId))setCitation(null);
  if(externalPdf&&identities.has(cardIdentity(externalPdf)))setExternalPdf(null);
  if(edgeSelected&&!boardRef.current.edges.some(edge=>edge.id===edgeSelected))setEdgeSelected(null);
  if(connecting&&removedIds.has(connecting)||connectionMenu&&removedIds.has(connectionMenu.from)||wire&&(removedIds.has(wire.from)||!!wire.target&&removedIds.has(wire.target)))cancelCanvasConnection();
  const nextDeleted=recycled.map(item=>({...item,board:result.boards.find(board=>board.id===item.board.id)!}));
  setDeletedBoards(nextDeleted);if(snapshotRef.current)snapshotRef.current={...snapshotRef.current,deletedBoards:nextDeleted};
  if(ids.some(id=>activePage===contentEntryId(id)))openWorkspacePage('boards');
  flash(t('{count} files and all their whiteboard references moved to trash','已将 {count} 个文件及所有画板引用移入回收站',{count:identities.size}));
 };
 const recycleFileContent=(id:string)=>recycleFileContents([id]);

 const restoreFileContent=(id:string)=>{
  const current=workspaceFilesRef.current;if(!current)return;
  const recycled=snapshotRef.current?.deletedBoards??deletedBoards;
  try{
   const activeIds=new Set(savedBoards.current.map(item=>item.id));
   const result=restoreWorkspaceContent(current,[...savedBoards.current,...recycled.map(item=>item.board)],id);
   // Rebase undo snapshots as well, so an unrelated undo cannot erase restored references.
   const restoredHistory=history.current.map(item=>restoreWorkspaceContent(current,[item],id).boards[0]);
   const restoredFuture=future.current.map(item=>restoreWorkspaceContent(current,[item],id).boards[0]);
   changeWorkspaceFiles(result.files);installFileBoards(result.boards.filter(item=>activeIds.has(item.id)));
   history.current=restoredHistory;future.current=restoredFuture;
   const nextDeleted=recycled.map(item=>({...item,board:result.boards.find(board=>board.id===item.board.id)!}));
   setDeletedBoards(nextDeleted);if(snapshotRef.current)snapshotRef.current={...snapshotRef.current,deletedBoards:nextDeleted};
   flash(t('File and available whiteboard references restored','文件及可恢复的画板引用已恢复'));
  }catch{const next=pruneRecycledContents(current);if(next!==current)changeWorkspaceFiles(next);flash(t('Could not restore this file. It may have expired or its references may conflict.','暂时无法恢复，文件可能已过保留期或引用发生冲突。'));}
 };
 const clearDailyExamples=()=>{
  const current=syncWorkspaceFiles(workspaceFilesRef.current,savedBoards.current);
  const protectedBoards=[...savedBoards.current,...(snapshotRef.current?.deletedBoards??deletedBoards).map(item=>item.board)];
  const ids=removableDailyExamples(current,protectedBoards,pdfMarks);if(!ids.length)return null;
  recycleFileContents(ids);
  const receipts=(workspaceFilesRef.current?.recycledContents||[]).filter(item=>ids.includes(item.content.id));
  if(!receipts.length)return null;
  return {count:receipts.length,undo:()=>{for(const receipt of receipts){
   const stillThere=workspaceFilesRef.current?.recycledContents?.find(item=>item.content.id===receipt.content.id&&item.deletedAt===receipt.deletedAt);
   if(stillThere)restoreFileContent(receipt.content.id);
  }}};
 };
 const chooseHomeFiles=(folderId:string|null)=>{homeImportFolder.current=folderId;homeFileInput.current?.click();};
 const importHomeFiles=(incoming:File[],folderId:string|null,daily=false,dailyPoint?:Point)=>{if(!incoming.length)return;const controller=new AbortController();fileImportControllers.current.add(controller);setFileImports(count=>count+1);const run=async()=>{try{const {importFile}=await import('./file-import');const {cards,errors}=await importLocalFileBatch(incoming,importFile,{signal:controller.signal,onProgress:setFileImportProgress});if(controller.signal.aborted)return;let current=syncWorkspaceFiles(workspaceFilesRef.current,savedBoards.current);const destination=folderId&&current.folders.some(folder=>folder.id===folderId)?folderId:null;for(const imported of cards){if(imported.kind==='database')continue;const now=new Date().toISOString(),id=crypto.randomUUID();const role=imported.kind==='pdf'?'literature':imported.kind==='note'?'notePage':imported.kind;const card:Card={...imported,id,x:0,y:0,width:360,createdAt:now,updatedAt:now,creationDateSource:'actual',contentRole:role};current=addWorkspaceContent(current,card,destination,role);if(daily){current=markDailyCapture(current,id,'daily');if(dailyPoint){const index=cards.indexOf(imported);current=positionDailyCapture(current,id,{x:dailyPoint.x+index*36,y:dailyPoint.y+index*36});}}}changeWorkspaceFiles(current);const message=errors.length?t('Imported {count} files. {errors}','已导入 {count} 个文件。{errors}',{count:cards.length,errors:errors.map(error=>`${error.name}: ${error.message}`).join(' / ')}):t('Imported {count} files','已导入 {count} 个文件',{count:cards.length});flash(message);return message;}catch(error){flash((error as Error).message);if(daily)throw error;return (error as Error).message;}finally{fileImportControllers.current.delete(controller);setFileImports(count=>Math.max(0,count-1));setFileImportProgress(null);}};const result=fileQueue.current.catch(()=>{}).then(run);fileQueue.current=result.then(()=>{},()=>{});return result;};
 const chooseObsidian=(folderId:string|null,format:'folder'|'zip')=>{obsidianImportFolder.current=folderId;(format==='folder'?obsidianFolderInput:obsidianZipInput).current?.click();};
 const importObsidian=(incoming:File[],format:'folder'|'zip')=>{
  if(!incoming.length)return;
  const folderId=obsidianImportFolder.current,controller=new AbortController();
  obsidianImportController.current=controller;fileImportControllers.current.add(controller);setFileImports(count=>count+1);setObsidianReport(null);
  const run=async()=>{
   try{
    const [{readStoredObsidianFolder,readStoredObsidianZip,obsidianImportPlanMatches,prepareStoredObsidianImport,mergeObsidianImport}]=await Promise.all([import('./obsidian-import')]);
    const source=format==='folder'?readStoredObsidianFolder(incoming):await readStoredObsidianZip(incoming[0],controller.signal);
    let stage=await readObsidianImportStage();
    if(stage&&workspaceFilesRef.current?.contents.some(content=>content.card.obsidianSource?.libraryId===stage?.plan.libraryId)){const same=obsidianImportPlanMatches(source,stage.plan);await saveWorkspace();await clearObsidianImportStage();stage=undefined;if(same){flash(t('The imported library has been saved.','已保存导入的笔记库。'));return;}}
    if(stage&&!obsidianImportPlanMatches(source,stage.plan)){if(!window.confirm(t('Another import is unfinished. Start this library instead? The original files and current workspace will be kept.','还有一个未完成的导入。要开始导入这个库吗？原文件和当前工作区都会保留。')))return;await clearObsidianImportStage();stage=undefined;}
    let libraryId=stage?.plan.libraryId||'';
    const prepared=await prepareStoredObsidianImport(source,{storeFile:async(file,name)=>{const id=crypto.randomUUID();await writeStoredFiles([{id,name,type:file.type,size:file.size,blob:file}]);return fileReferencePrefix+id;}},{signal:controller.signal,onProgress:setFileImportProgress,resume:stage,
      onPlan:async plan=>{libraryId=plan.libraryId;await writeObsidianImportPlan(plan,folderId);},onCheckpoint:entry=>writeObsidianImportCheckpoint(libraryId,entry)});
    if(controller.signal.aborted)return;
    const rawSources=new Set(prepared.cards.map(item=>item.card.storedDocument?.source).filter(Boolean));
    for(const reference of fileReferences(prepared)){if(rawSources.has(reference)||!reference.startsWith(fileReferencePrefix))continue;const file=await readStoredFile(reference.slice(fileReferencePrefix.length));if(!file)throw new Error(t('An imported attachment could not be read. Select the same folder to resume.','导入的附件无法读取，请重新选择同一文件夹继续。'));fileUrl(file);}
    const merged=mergeObsidianImport(syncWorkspaceFiles(workspaceFilesRef.current,savedBoards.current),prepared,stage?.parentId??folderId);
    flushSync(()=>changeWorkspaceFiles(resolveWorkspace(merged.files)));
    await saveWorkspace();
    await clearObsidianImportStage();
    openWorkspacePage('boards');
    const notes=prepared.cards.filter(item=>item.card.kind==='note'&&/\.md$/i.test(item.path)).length;
    setObsidianReport({notes,attachments:source.files.filter(item=>!/\.md$/i.test(item.path)).length,skipped:prepared.skipped,warnings:prepared.warnings});
    flash(t('Imported {count} Obsidian notes','已导入 {count} 篇 Obsidian 笔记',{count:notes}));
   }catch(error){if(!controller.signal.aborted)flash((error as Error).message);}
   finally{if(obsidianImportController.current===controller)obsidianImportController.current=null;fileImportControllers.current.delete(controller);setFileImports(count=>Math.max(0,count-1));setFileImportProgress(null);}
  };
  fileQueue.current=fileQueue.current.catch(()=>{}).then(run);
 };
 const homeBrowser=useWorkspaceFileBrowser({files:workspaceFiles,boards:libraryBoards,onChangeFiles:changeWorkspaceFiles,onNavigateHome:()=>openWorkspacePage('boards'),onOpenEntry:openFileEntry,onOpenContent:id=>openContent(id,null),onCreateBoard:()=>newBoard(),onCreateNotePage:newNotePage,onImportFiles:chooseHomeFiles,onImportObsidian:chooseObsidian,onDropFiles:importHomeFiles,onPatchContent:patchFileContent,onReference:referenceFile,onRecycleContent:recycleFileContent,onDeleteBoard:deleteBoard,onRenameBoard:renameBoard,onCreateSummary:newSummary,importing:fileImports>0,importProgress:fileImportProgress,onPauseImport:obsidianImportController.current?()=>{obsidianImportController.current?.abort();flash(t("Import paused. Select the same folder again to continue.","已暂停导入，重新选择同一文件夹即可继续。"));}:undefined,statusMessage:notice?shortcut(translateSystemMessage(notice)):undefined});
 // Source references and imported links stay within the current workspace.
 const resolveNoteSource=useCallback((id:string)=>workspaceFilesRef.current?.contents.find(item=>item.id===id)?.card||savedBoards.current.flatMap(item=>item.cards).find(card=>(card.sharedId||card.id)===id||card.id===id),[]);
 useEffect(()=>{
  const followSource=(href:string)=>{
   const source=parseNoteSource(href);if(!source)return false;
   const target=resolveNoteSource(source.contentId);
   if(!target){flash(t('The source is unavailable. Its saved name is preserved.','来源已不存在，拖入时的名称仍保留。'));return true;}
   const opened=openContent(source.contentId);
   if(opened?.card.kind==='pdf')setCitation({origin:'live',id:0,cardId:opened.card.id,label:source.title,location:source.pages?.join(', ')||'',summary:source.viaTitle||source.title,page:source.pages?.[0],...(source.pages?.length===1&&source.quote?{evidenceText:source.quote}:{})});
   return true;
  };
  const follow=(event:MouseEvent)=>{const link=event.target instanceof Element?event.target.closest('a[href]'):null;const href=link?.getAttribute('href')||'';if(!link?.closest('.workspace-shell'))return;if(parseNoteSource(href)){event.preventDefault();event.stopPropagation();followSource(href);return;}const id=contentLinkId(href);if(!id)return;event.preventDefault();event.stopPropagation();if(resolveNoteSource(id))openContent(id);else flash(t('This linked content is no longer available.','链接的内容已不存在。'));};
  const fromEditor=(event:Event)=>{const id=(event as CustomEvent<unknown>).detail;if(typeof id!=='string')return;if(resolveNoteSource(id))openContent(id);else flash(t('This linked content is no longer available.','链接的内容已不存在。'));};
  const fromSource=(event:Event)=>{const href=(event as CustomEvent<unknown>).detail;if(typeof href==='string')followSource(href);};
  document.addEventListener('click',follow,true);window.addEventListener(openContentLinkEvent,fromEditor);window.addEventListener(openNoteSourceEvent,fromSource);
  return()=>{document.removeEventListener('click',follow,true);window.removeEventListener(openContentLinkEvent,fromEditor);window.removeEventListener(openNoteSourceEvent,fromSource);};
 });
 const searchAllFiles=useCallback(()=>setGlobalSearchOpen(true),[]);
 const activeFile=activePage.startsWith('content:')?workspaceFiles.contents.find(content=>content.id===activePage.slice(8)):undefined;
 const readingIdentity=reading?.sharedId||reading?.id;
 const readingContent=reading?(workspaceFiles.contents.find(content=>content.id===readingIdentity)||workspaceFiles.contents.find(content=>content.variants?.some(variant=>variant.cardId===reading.id))||(reading.pdf?workspaceFiles.contents.find(content=>content.role==='literature'&&content.card.pdf?.url===reading.pdf!.url):undefined)):undefined;
 const readerAiScope=useMemo(()=>activeFile?workspaceReaderBoard(activeFile):null,[activeFile]);
 const aiScope=useMemo(()=>readerAiScope||{...board,cards:board.cards.filter(card=>!isDatabaseCard(card))},[readerAiScope,board]);
 const aiActionCards=new Set(aiScope.cards.map(card=>card.id));
 const aiActionBoard:AiBoardContext|undefined=storageReady&&activePage==='canvas'&&!reading&&boardList.some(item=>item.id===board.id)?{boardId:board.id,cards:aiScope.cards.map(card=>({id:card.id,title:card.title.slice(0,200),kind:card.kind})),edges:board.edges.filter(edge=>aiActionCards.has(edge.from)&&aiActionCards.has(edge.to)).map(({from,to})=>({from,to}))}:undefined;
 const agentTargetRef=useRef<string|null>(null),agentTargetId=aiActionBoard?.boardId??null;
 useLayoutEffect(()=>{agentTargetRef.current=agentTargetId;},[agentTargetId]);
 const [pendingAiCard,setPendingAiCard]=useState<PendingAiCard|null>(null);
 const pendingAiCardRef=useRef<PendingAiCard|null>(null);
 const changeAiGeneration=(requestId:string,generation:AiBoardGeneration|null,cancel?:()=>void)=>{
  const previous=pendingAiCardRef.current;
  if(!generation){if(previous?.requestId===requestId){pendingAiCardRef.current=null;setPendingAiCard(null);}return;}
  if(generation.boardId!==agentTargetRef.current||!cancel)return;
  const isNew=previous?.requestId!==requestId;
  const point=isNew?placeGeneratingCard(toWorld(center(),readView()),boardRef.current.cards,currentSizes.current):{x:previous.x,y:previous.y};
  const next:PendingAiCard={...generation,requestId,cancel,...point};
  pendingAiCardRef.current=next;
  if(!isNew){setPendingAiCard(next);return;}
  // Do not share the delayed navigation frame: another reveal could cancel it.
  // Mount and focus together, before more stream events or the final save.
  settleCanvasNavigation();
  const surface=canvasRef.current?.getBoundingClientRect();
  const sidebarSpace=surface?(parseFloat(getComputedStyle(canvasRef.current!).getPropertyValue('--canvas-sidebar-space'))||0):0;
  const panel=document.querySelector<HTMLElement>('.ai-canvas.ai-bottom[data-state="open"]')?.getBoundingClientRect();
  const target=surface?generatingCardView(point,{width:surface.width-sidebarSpace,bottom:panel?panel.top-surface.top-16:surface.height-64}):null;
  flushSync(()=>{setPendingAiCard(next);if(target)setView(target);});
 };
 useEffect(()=>{if(pendingAiCardRef.current&&pendingAiCardRef.current.boardId!==agentTargetId){pendingAiCardRef.current.cancel();pendingAiCardRef.current=null;setPendingAiCard(null);}},[agentTargetId]);
 const applyAgentActions=async(actions:AiBoardActions,details:AiOperationDetails,layoutSnapshot?:AiLayoutSnapshot)=>{
  if(!aiActionBoard||boardRef.current.id!==actions.boardId)throw new Error(t('Return to the original whiteboard before creating cards or connections.','请返回原画板后再生成卡片或连线。'));
  const result=applyAiBoardActions(boardRef.current,actions,{layoutSnapshot,point:toWorld(center(),readView()),measuredHeights:currentSizes.current,appliedActionIds:new Set([...appliedAgentActions.current,...(boardRef.current.aiOperations||[]).map(item=>item.id)])});
  if(result.board!==boardRef.current){const receipt=createAiOperationRecord(boardRef.current,result.board,actions.id,details);settleCanvasNavigation();aiCanvasFeedback.prepareMotion();commit(()=>({...result.board,aiOperations:[...(boardRef.current.aiOperations||[]),receipt]}));}
  await saveWorkspace();
  appliedAgentActions.current.add(actions.id);
  if(agentTargetRef.current===actions.boardId&&result.cardIds.length&&!result.alreadyApplied){
   setEditing(null);setSelected(null);setMulti(result.cardIds);
   // Keep the camera still while existing cards travel to their new positions.
   if(!result.movedCards)scheduleBoardView(()=>{
    const cardsBounds=selectionBounds(boardRef.current.cards,result.cardIds,currentSizes.current);if(!cardsBounds)return;
    const boxes=[cardsBounds,...(boardRef.current.sections||[]).filter(section=>result.sectionIds.includes(section.id)).map(section=>({...section,y:section.y-32,height:section.height+32}))];
    const left=Math.min(...boxes.map(box=>box.x)),top=Math.min(...boxes.map(box=>box.y));
    const bounds={x:left,y:top,width:Math.max(...boxes.map(box=>box.x+box.width))-left,height:Math.max(...boxes.map(box=>box.y+box.height))-top};
    const surface=canvasRef.current?.getBoundingClientRect();if(!surface)return;
    const sidebarSpace=parseFloat(getComputedStyle(canvasRef.current!).getPropertyValue('--canvas-sidebar-space'))||0;
    const composer=document.querySelector<HTMLElement>('.ai-canvas.ai-bottom[data-state="open"] .ai-compose-slot')?.getBoundingClientRect();
    const width=Math.max(120,surface.width-sidebarSpace),bottom=composer?Math.min(surface.height-64,composer.top-surface.top-16):surface.height-64;
    const c={x:width/2,y:(72+bottom)/2},z=clamp(Math.min((width-120)/bounds.width,Math.max(80,bottom-96)/bounds.height,CANVAS_ZOOM_BASE),CANVAS_ZOOM_MIN,CANVAS_ZOOM_MAX);
    setView({zoom:z,x:c.x-(bounds.x+bounds.width/2)*z,y:c.y-(bounds.y+bounds.height/2)*z});
   },actions.boardId);
  }

  return{id:actions.id,createdCards:result.createdCards,createdConnections:result.createdConnections,createdSections:result.createdSections,movedCards:result.movedCards,updatedSections:result.updatedSections,suggestedUpdates:result.suggestedUpdates};
 };
 const readerCard=activeFile?.card||reading;
 const readerIsImage=readerCard?.kind==='image'&&!readerCard.pdfExcerpt;
 const readerInformationOpen=informationOpen&&!readerIsImage;
 const readerAiMode=readerCard?(aiMode==='floating'?'sidebar':aiMode):(canvasAiDocked?'sidebar':'closed');
 const canvasAiVisible=storageReady&&activePage==='canvas'&&!reading&&!atlasOpen&&!showBoards&&libraryMode!=='page'&&!expandedDatabaseCard&&!flashlightOn;
 const aiVisible=!!activeFile||!!reading||canvasAiVisible;
 const aiPresentation=readerCard?workspaceReaderPresentation(readerCard):{expandedImage:false};
 const toggleReaderAi=()=>{if(!activeFile)return;if(aiMode!=='closed'){setAiMode('closed');return;}setCitation(null);setEditing(null);setAiRequest(previous=>({nonce:previous.nonce+1,cardId:activeFile.card.id,boardId:activeFile.id}));setAiMode('sidebar');};
 const saveReaderAnswer=(title:string,body:string,blocks?:Card['blocks'])=>{if(!activeFile)return;const current=syncWorkspaceFiles(workspaceFilesRef.current,savedBoards.current),now=new Date().toISOString();const card:Card={id:crypto.randomUUID(),kind:'note',contentRole:'note',sourceContentId:activeFile.id,title,body,...(blocks?{blocks}:{}),x:0,y:0,width:360,createdAt:now,updatedAt:now,creationDateSource:'actual'};const folderId=current.entries.find(entry=>entry.contentId===activeFile.id)?.folderId??null;changeWorkspaceFiles(addWorkspaceContent(current,card,folderId,'note'));flash(t('Answer saved as a note card','已将回答保存为笔记卡'));};
 const sidePanel=useMemo<SidePanel|null>(()=>{if((activePage!=='canvas'&&!activeFile)||libraryMode||showBoards)return null;if(readerInformationOpen)return{type:'information',besideAi:readerAiMode==='sidebar'};if(reading||activeFile)return null;const source=citation&&(canvasAiVisible||readerAiMode!=='closed')?board.cards.find(card=>card.id===citation.cardId):null;return source?{type:'citation',card:source,citation:citation!,besideAi:readerAiMode==='sidebar'}:null;},[reading,activeFile,activePage,libraryMode,showBoards,readerInformationOpen,citation,canvasAiVisible,readerAiMode,board.cards]);
 const readingMoreActions=useWorkspaceContentMore({onDownload:downloadAttachment,onRecycleContent:id=>{setReadId(null);setTranslationId(null);setCitation(null);recycleFileContent(id);},content:readingContent,contents:workspaceFiles.contents,boards:libraryBoards,onChange:patch=>{if(readingContent)patchFileContent(readingContent.id,patch);},onOpenContent:openContent,onAddToBoard:homeBrowser.addToBoard,onEditMetadata:readingContent?()=>homeBrowser.editContentMetadata(readingContent.id):undefined});
 const workspaceTabs=[{id:'workspace:daily',title:t('Daily','日常'),kind:'home' as const},{id:'workspace:home',title:t('All files','所有文件'),kind:'home' as const},...boardList,...workspaceFiles.contents.filter(content=>content.role!=='text').map(content=>({id:contentEntryId(content.id),title:content.card.title,kind:content.role})),...databases.map(database=>({id:'database:'+database.id,title:database.title,kind:'database' as const}))];
 // Canvas readers keep the source board selected; independent file tabs stay separate.
 const activeTabId=activeFile?(contentReturnBoard||contentEntryId(activeFile.id)):activePage==='canvas'?board.id:null;
 const documentTabs=workspaceTabs.filter(tab=>!tab.id.startsWith('workspace:')&&!tab.id.startsWith('database:'));
 const boardTabs=useBoardTabs({boards:documentTabs,activeId:activeTabId,ready:storageReady,onSelect:selectTab,onEmpty:()=>openWorkspacePage('boards')});
 const hasHomeSidebar=activePage==='canvas'||activePage==='boards'||!!activeFile||databasesOpen;
 const workspaceHistory=useWorkspaceHistory({page:activePage,boardId:board.id,readerReturnBoardId:contentReturnBoard,boardIds:workspaceTabs.map(b=>b.id),ready:storageReady,onNavigate:entry=>{if(entry.page==='canvas'&&entry.boardId)selectTab(entry.boardId);else if(entry.page.startsWith('content:'))openContent(entry.page.slice(8),entry.returnBoardId??null);else if(entry.page.startsWith('database:')){const id=entry.page.slice(9);if(databases.some(database=>database.id===id))openDatabase(id);else openDatabases();}else if(['daily','boards','library','atlas','databases'].includes(entry.page))openWorkspacePage(entry.page);}});
 const expandedDatabaseReference=expandedDatabaseCard?savedBoards.current.find(item=>item.id===expandedDatabaseCard.boardId)?.cards.find(card=>card.id===expandedDatabaseCard.cardId):undefined;
 const expandedDatabase=databases.find(database=>database.id===expandedDatabaseReference?.databaseRef?.databaseId);
 const shellStyle={'--workspace-sidebar-offset':`${52+(hasHomeSidebar&&open&&!isMobile?280:0)}px`} as CSSProperties;
 // Global search has its own shortcut so it also works while reading a card.
 useEffect(()=>{const search=(event:KeyboardEvent)=>{if(event.defaultPrevented||event.isComposing||!storageReady||openMobile||settingsOpen||searchOpen||helpOpen||uploadOpen||recycleOpen||pendingPaste||document.querySelector('[role="dialog"][aria-modal="true"]'))return;if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();searchAllFiles();}};window.addEventListener('keydown',search);return()=>window.removeEventListener('keydown',search);},[storageReady,openMobile,settingsOpen,searchOpen,helpOpen,uploadOpen,recycleOpen,pendingPaste,searchAllFiles]);
 const locateGlobalCard=(card:Card,source:string)=>{setGlobalSearchOpen(false);setReadId(null);setAiMode('closed');setPinnedId(null);setCitation(null);setEditing(null);if(source!==boardRef.current.id)switchBoard(source);else{navigate('canvas');setShowBoards(false);setLibraryMode(null);setMulti([]);setOpenMobile(false);}scheduleBoardView(()=>{setReadId(null);setTranslationId(null);focusCard(card);});};
 const libraryLocate=(card:Card,source:string)=>{switchBoard(source);scheduleBoardView(()=>{focusCard(card);setReadId(card.id);});};
 const libraryAdd=(card:Card,source:string)=>{if(!savedBoards.current.some(item=>item.id===boardRef.current.id)){homeBrowser.addToBoard(cardIdentity(card));return;}setLibraryMode(null);const existing=boardRef.current.cards.find(instance=>cardIdentity(instance)===cardIdentity(card));if(source===board.id&&existing){navigate('canvas');scheduleBoardView(()=>{setReadId(null);setTranslationId(null);focusCard(existing);});return;}const point=toWorld(center(),readView());const added=libraryInstance(card,{x:point.x-card.width/2,y:point.y-100},true,crypto.randomUUID());commit(b=>({...b,cards:[...b.cards,added]}));scheduleBoardView(()=>focusCard(added));flash(t("Card added to whiteboard · ⌘Z to undo", "卡片已添加到画板 · ⌘Z 撤销"));};
 const finishPaste=(sync:boolean)=>{if(!pendingPaste)return;const added=libraryInstance(pendingPaste.card,pendingPaste.point,sync,crypto.randomUUID());commit(b=>({...b,cards:[...b.cards,added]}));setPendingPaste(null);setMulti([]);setSelected(added.id);setEditing(null);flash(sync?t("Synced to the whiteboard. Content edits update other references.", "已同步到画板，正文修改会同步到其他引用"):t("Created a new independent card", "已创建独立的新卡片"));};
 const dropPdfExcerpt=(source:Card,mark:PdfMark,point:{clientX:number;clientY:number})=>{const r=canvasRef.current?.getBoundingClientRect();const landing=document.elementFromPoint(point.clientX,point.clientY);if(!r||!landing||!canvasRef.current?.contains(landing)||reading||showBoards||libraryMode==='page'||point.clientX<r.left||point.clientX>r.right||point.clientY<r.top||point.clientY>r.bottom)return;const pos=toWorld(local(point),readView());const id=crypto.randomUUID();const libraryNote=workspaceFilesRef.current?.contents.find(content=>!content.card.pdfExcerpt?.independent&&content.card.pdfExcerpt?.pdf.url===source.pdf?.url&&content.card.pdfExcerpt?.mark.id===mark.id);const excerpt:Card=libraryNote?libraryInstance(libraryNote.card,pos,true,id):{id,kind:mark.image?'image':'note',image:mark.image,title:mark.text.replace(/\s+/g,' '),body:mark.note||'',x:pos.x,y:pos.y,width:420,height:Math.min(640,Math.max(300,120+Math.ceil(mark.text.length/30)*28+(mark.note?80:0))),pdfExcerpt:{sourceId:source.id,sourceTitle:source.title,pdf:clone(source.pdf!),mark:clone(mark)}};commit(b=>({...b,cards:[...b.cards,excerpt]}));setMulti([]);setSelected(id);setEditing(null);flash(t("PDF excerpt card created; use its toolbar to return to the original", "已创建 PDF 摘录卡，可从工具栏返回原文"));};
 const aiAnswerDropPoint=(event:{clientX:number;clientY:number})=>{const r=canvasRef.current?.getBoundingClientRect();if(!storageReady||!r||!r.width||!r.height||reading||atlasOpen||showBoards||libraryMode==='page'||event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)return null;return toWorld(local(event),readView());};
 const placeAiAnswer=(note:{title:string;body:string;blocks?:Card['blocks']},event:{clientX:number;clientY:number})=>{const point=aiAnswerDropPoint(event);if(!point)return false;createCard(point,'note',note);setMulti([]);setEdgeSelected(null);flash(t("Selected text saved as a note card", "已将选中文字保存为笔记卡"));return true;};
 const aiAnswerDragOver=(event:RDrag<HTMLElement>)=>{if(!Array.from(event.dataTransfer.types).includes(aiAnswerDragType))return;event.preventDefault();event.stopPropagation();event.dataTransfer.dropEffect=aiAnswerDropPoint(event)?'copy':'none';};
 const dropAiAnswer=(event:RDrag<HTMLElement>)=>{if(!Array.from(event.dataTransfer.types).includes(aiAnswerDragType))return;event.preventDefault();event.stopPropagation();const note=parseAiAnswerDrag(event.dataTransfer.getData(aiAnswerDragType));if(note)placeAiAnswer(note,event);};
 const recentContentDropPoint=(event:RDrag<HTMLElement>)=>{const surface=canvasRef.current,r=surface?.getBoundingClientRect();if(!storageReady||activePage!=='canvas'||reading||atlasOpen||showBoards||libraryMode==='page'||!surface||!r?.width||!r.height||!(event.target instanceof Node)||!surface.contains(event.target)||event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)return null;return toWorld(local(event),readView());};
 const recentContentDragOver=(event:RDrag<HTMLElement>)=>{if(!Array.from(event.dataTransfer.types).includes(recentContentDragType))return;event.preventDefault();event.stopPropagation();event.dataTransfer.dropEffect=recentContentDropPoint(event)?'copy':'none';};
 const dropRecentContent=(event:RDrag<HTMLElement>)=>{if(!Array.from(event.dataTransfer.types).includes(recentContentDragType))return;event.preventDefault();event.stopPropagation();const point=recentContentDropPoint(event),entryId=readRecentContentDrag(event.dataTransfer);if(!point||!entryId)return;const files=syncWorkspaceFiles(workspaceFilesRef.current,savedBoards.current);const added=prepareRecentContentCard(files,entryId,point,crypto.randomUUID());if(!added)return;commit(current=>({...current,cards:[...current.cards,added]}));setMulti([]);setEdgeSelected(null);setSelected(added.id);setEditing(null);setConnecting(null);setWire(null);setSectionTool(false);scheduleBoardView(()=>canvasRef.current?.querySelector<HTMLElement>(`[data-card-id="${added.id}"]`)?.focus({preventScroll:true}),boardRef.current.id);flash(t('Synced card added · ⌘Z to undo','已添加同步卡 · ⌘Z 撤销'));};
 const updatePdfNote=(source:Card,id:string,note:string)=>{const url=source.pdf!.url;commit(b=>updatePdfExcerptNote(b,url,id,note));savedBoards.current=savedBoards.current.map(b=>updatePdfExcerptNote(b,url,id,note));setBoardList(savedBoards.current.map(({id,title,pinnedAt})=>({id,title,pinnedAt})));};
 const updateRegistryPdfNote=(source:Card,markId:string,note:string)=>{let current=syncWorkspaceFiles(workspaceFilesRef.current,savedBoards.current);let next=savedBoards.current;for(const content of current.contents){if(!content.card.pdfExcerpt?.independent&&content.card.pdfExcerpt?.pdf.url===source.pdf?.url&&content.card.pdfExcerpt?.mark.id===markId){const result=patchWorkspaceContent(current,next,content.id,{body:note,blocks:undefined,pdfExcerpt:{...content.card.pdfExcerpt,mark:{...content.card.pdfExcerpt.mark,note}}});current=result.files;next=result.boards;}}changeWorkspaceFiles(current);installFileBoards(next);};
 // Atlas edits activate the source board and reuse the existing save queue.
 const beginMemoryEdit=(memory:LumiorMemory)=>{
  const locations=memory.locations.filter(location=>savedBoards.current.some(b=>b.id===location.boardId&&b.cards.some(c=>c.id===location.cardId)));
  const source=locations.find(location=>location.boardId===boardRef.current.id)||locations[0];
  if(!source)return false;
  if(source.boardId!==boardRef.current.id)switchBoard(source.boardId,{keepAtlas:true});
  return true;
 };
 const editMemory=(memory:LumiorMemory,patch:Partial<Card>)=>{
  if(!beginMemoryEdit(memory))return;
  const source=memory.locations.find(location=>location.boardId===boardRef.current.id);
  if(source)updateCard(source.cardId,patch);
 };
 const thesisEntryHandled=useRef(false);
 const thesisEntryActions=useRef({switchBoard,saveWorkspace});
 useLayoutEffect(()=>{thesisEntryActions.current={switchBoard,saveWorkspace};});
 useEffect(()=>{
  if(!storageReady||thesisEntryHandled.current)return;
  const {switchBoard:openThesisBoard,saveWorkspace:saveThesisWorkspace}=thesisEntryActions.current;
  const params=new URLSearchParams(window.location.search),projectId=params.get('thesisImport'),requestedSkill=params.get('thesisSkill');
  if(!projectId&&!requestedSkill)return;thesisEntryHandled.current=true;
  void (async()=>{
   const {isThesisSkill}=await import('../lib/thesis/model');
   const {aiHistoryRepository,newAiChat}=await import('./ai-chat-store');
   let next:Board;
   if(projectId){
    const existing=savedBoards.current.find(b=>b.thesis?.importedProjectId===projectId);
    if(existing){openThesisBoard(existing.id);return;}
    const {listThesisProjects}=await import('./thesis-store');
    const project=(await listThesisProjects()).find(p=>p.id===projectId);if(!project)throw new Error('找不到旧论文项目，原资料未更改。');
    const {migrateThesisProject}=await import('./thesis-board-migration');const migrated=await migrateThesisProject(project);next=migrated.board;
    const repo=aiHistoryRepository(next.id);await repo.load(next.id);await repo.save(migrated.history);
   }else{
    if(!isThesisSkill(requestedSkill))return;
    const {enableBoardThesis}=await import('./thesis-board');next=enableBoardThesis({id:crypto.randomUUID(),title:'MBA 论文',cards:[],edges:[]});
    const chat=newAiChat(next.id,[],Date.now(),requestedSkill);chat.draft=`/${requestedSkill}`;
    const repo=aiHistoryRepository(next.id);await repo.load(next.id);await repo.save({version:1,boardId:next.id,activeId:chat.id,chats:[chat]});
   }
   savedBoards.current=[...savedBoards.current,next];setBoardList(savedBoards.current.map(({id,title,pinnedAt})=>({id,title,pinnedAt})));openThesisBoard(next.id);await saveThesisWorkspace();flash(projectId?'已复制到论文画板，原论文项目保留':'已创建论文画板');
  })().catch(e=>flash(e.message)).finally(()=>{const url=new URL(window.location.href);url.searchParams.delete('thesisImport');url.searchParams.delete('thesisSkill');window.history.replaceState(null,'',url.pathname+url.search+url.hash);});
 },[storageReady]);
 const multiBounds=selectionBounds(board.cards,multi,sizes);
 const showMultiSelection=!!multiBounds&&multi.length>1&&!marquee&&!editing&&!sectionTool&&!connecting&&!flashlightOn;
 const toolbarCard=board.cards.find(card=>card.id===(multi.length===1?multi[0]:selected));
 const showSelectionToolbar=showMultiSelection&&canvasSize.width>=128;
 const showSingleCardToolbar=!!toolbarCard&&toolbarCard.kind!=='text'&&multi.length<2&&!marquee&&!sectionTool&&!connecting&&!flashlightOn&&!selectedSection&&!edgeSelected;
 const showCanvasToolbar=showSelectionToolbar||showSingleCardToolbar;
 useCanvasToolbarMotion(cardToolbarHost,showCanvasToolbar);
 const revealCanvasAiReferences=(ids:string[],top:number)=>{
  if(pendingAiCardRef.current||!ids.length||dragging||editing||space||reading)return;
  const surface=canvasRef.current?.getBoundingClientRect();if(!surface)return;
  const bounds=selectionBounds(boardRef.current.cards,ids,currentSizes.current);if(!bounds)return;
  const current=readView(),bottom=surface.top+current.y+(bounds.y+bounds.height)*current.zoom;
  const safeBottom=top-20,safeTop=surface.top+72,cardTop=surface.top+current.y+bounds.y*current.zoom;
  if(bottom>safeBottom&&cardTop>=safeTop){const shift=Math.min(bottom-safeBottom,Math.max(0,cardTop-safeTop));if(shift>0)setView({...current,y:current.y-shift});}
 };
 const showInformationSidebar=()=>{setLibraryMode(null);setCitation(null);setInformationOpen(true);};
 const addSidebarCard=(ownerId:string,cardId:string)=>{setPdfFocus(undefined);setInformationRefs(previous=>addInformationSidebarCard(previous,ownerId,cardId));setPinnedIdState(cardId);setInformationFocus({key:informationSidebarKey(ownerId,cardId),request:{nonce:Date.now()}});setInformationOpen(true);setCitation(null);};
 const updateSidebarCard=(ownerId:string,cardId:string,patch:Partial<Card>)=>{if(ownerId===workspaceContentSidebarId){const content=workspaceFilesRef.current?.contents.find(item=>item.card.id===cardId);if(content)patchFileContent(content.id,patch);return;}if(ownerId===boardRef.current.id){updateCard(cardId,patch);return;}const boards=savedBoards.current.map(item=>item.id===boardRef.current.id?boardRef.current:item);const source=boards.find(item=>item.id===ownerId);if(!source)return;const result=patchCanvasCard(source,cardId,patch,boards);if(result.board===source)return;savedBoards.current=result.boards;const active=result.boards.find(item=>item.id===boardRef.current.id);if(active&&active!==boardRef.current){record(boardRef.current);boardRef.current=active;setBoard(active);}setBoardList(result.boards.map(({id,title,pinnedAt})=>({id,title,pinnedAt})));if(snapshotRef.current)snapshotRef.current={...snapshotRef.current,boards:result.boards};};
 const updateSidebarVideo=(ownerId:string,cardId:string,patch:Partial<Card>,expected:NonNullable<Card['video']>)=>{const card=ownerId===workspaceContentSidebarId?workspaceFilesRef.current?.contents.find(item=>item.card.id===cardId)?.card:savedBoards.current.find(item=>item.id===ownerId)?.cards.find(item=>item.id===cardId);if(card?.kind!=='video'||!canReplaceVideoCaptions(card.video,expected)||!patch.video?.transcriptUrl||!patch.video.subtitleUrl)return false;updateSidebarCard(ownerId,cardId,{video:{...card.video!,transcriptUrl:patch.video.transcriptUrl,subtitleUrl:patch.video.subtitleUrl}});return true;};
 const expandSidebarCard=(ownerId:string,cardId:string)=>{if(ownerId===workspaceContentSidebarId){const content=workspaceFilesRef.current?.contents.find(item=>item.card.id===cardId);if(content){openContent(content.id);setInformationOpen(true);}return;}if(ownerId!=='external-pdf-sources'&&ownerId!==boardRef.current.id)switchBoard(ownerId);setLibraryMode(null);setReadId(cardId);setInformationOpen(true);};
 return <NoteSourceProvider value={resolveNoteSource}><TabReadingSessionProvider boardId={activePage.startsWith('content:')?activePage:board.id} validBoardIds={[...readingBoardIds,...workspaceFiles.contents.map(content=>contentEntryId(content.id))]} resetKey={readingSessionReset}><PdfAnnotationsProvider marks={pdfMarks} onMarksChange={setPdfMarks} onDrop={dropPdfExcerpt}>

 <div className="workspace-shell" data-daily={activePage==='daily'} data-file-reader={!!activeFile} data-expanded-reader={!!readerCard} data-reader-kind={readerIsImage?'image':readerCard?.kind} data-reader-ai-open={!!readerCard&&readerAiMode==='sidebar'} data-information-open={readerInformationOpen} data-information-with-ai={readerInformationOpen&&readerAiMode==='sidebar'} style={shellStyle} inert={!storageReady}><BoardTabs boards={documentTabs} tabs={boardTabs.tabs} activeId={activeTabId} onSelect={boardTabs.select} onClose={boardTabs.close} onNew={databasesOpen?newDatabase:newBoard} newKind={databasesOpen?'database':'board'} onToggleSidebar={toggleSidebar} expandedSidebar={!isMobile&&hasHomeSidebar&&open} sidebarOpen={hasHomeSidebar&&(isMobile?openMobile:open)} hasSidebar={hasHomeSidebar} onBack={workspaceHistory.back} onForward={workspaceHistory.forward} canGoBack={workspaceHistory.canGoBack} canGoForward={workspaceHistory.canGoForward}/><div className="workspace-body">
 <WorkspaceSidebar boards={boardList} currentId={board.id} onDaily={()=>openWorkspacePage('daily')} activeView={activePage==='daily'?'daily':databasesOpen?'databases':activePage==='library'?'library':activePage==='atlas'?'atlas':activePage==='boards'?'boards':'canvas'} onBoards={homeBrowser.goHome} homePanel={homeBrowser.sidebar} allFilesActive={activePage==='boards'&&!workspaceFiles.navigation?.selectedFolderId} onNewNotePage={homeBrowser.createNotePage} onNewFolder={homeBrowser.newFolder} onImportFiles={homeBrowser.importFiles} onLibrary={()=>openWorkspacePage('library')} onNewBoard={newBoard} onSearch={searchAllFiles} onSettings={()=>setSettingsOpen(true)} onRecycle={()=>{setRecycleOpen(true);}} onMemoryAtlas={()=>openWorkspacePage('atlas')} onOpen={switchBoard} onRename={renameBoard} onDuplicate={duplicateBoard} onDelete={deleteBoard} onPin={pinBoard} onDatabases={openDatabases} databasePanel={<DatabaseSidebar databases={databases} activeId={selectedDatabase?.id||null} onNew={newDatabase} onOpen={openDatabase} onRename={renameDatabase} onDuplicate={duplicateDatabase} onDelete={setDeleteDatabaseId} onPin={pinDatabase}/>}/>
 <div className="workspace-stage">
 <div className="workspace-content"><div style={{display:"contents"}} inert={false}><CanvasSidebarTools/>
 {databasesOpen&&(selectedDatabase?<DatabasePage key={selectedDatabase.id} database={selectedDatabase} onAddToBoard={(databaseId,viewId)=>setDatabasePicker({databaseId,viewId,boardId:boardRef.current.id})} onUpdate={updateDatabase} onUpload={uploadDatabaseFiles} saveStatus={saveStatus} autoRename={renameDatabaseId===selectedDatabase.id} onRenameEnd={()=>setRenameDatabaseId(null)}/>:<DatabaseEmpty onNew={newDatabase}/>)}
 {storageReady&&<DailyHome onClearExamples={clearDailyExamples} renderCard={renderDailyCard} files={workspaceFiles} boards={libraryBoards} visible={activePage==='daily'} onNewNote={newDailyNote} onVideo={addDailyVideo} onUse={ids=>{if(workspaceFilesRef.current)changeWorkspaceFiles(touchDailyCaptures(workspaceFilesRef.current,ids));}} onPatch={patchFileContent} onPositions={positions=>changeWorkspaceFiles(positionDailyCaptures(syncWorkspaceFiles(workspaceFilesRef.current,savedBoards.current),positions))} onImport={(incoming,point)=>importHomeFiles(incoming,null,true,point)} onSaveAnswer={saveDailyAnswer} onOpenContent={id=>openContent(id,null)} onOpenBoard={selectTab} onRecycle={recycleFileContents} onLink={(id,target)=>{const owner=savedBoards.current.find(item=>item.id===target);if(owner){if(!owner.cards.some(card=>cardIdentity(card)===id))referenceFile(id,target);else changeWorkspaceFiles(organizeDailyCapture(syncWorkspaceFiles(workspaceFilesRef.current,savedBoards.current),id));}}} onPosition={(id,position)=>changeWorkspaceFiles(positionDailyCapture(syncWorkspaceFiles(workspaceFilesRef.current,savedBoards.current),id,position))} onDismiss={(id,target)=>changeWorkspaceFiles(dismissDailyClue(syncWorkspaceFiles(workspaceFilesRef.current,savedBoards.current),id,target))}/>}
 {showBoards&&homeBrowser.home}
 {homeBrowser.dialogs}
 {activeFile&&<WorkspaceContentReader onDownload={downloadAttachment} onRecycleContent={recycleFileContent} key={activeFile.id} content={activeFile} onTranslationCreated={imported=>addTranslationFile(imported,activeFile.id)} initialTranslation={translationId===activeFile.card.id} aiOpen={aiMode!=='closed'} onAi={toggleReaderAi} informationOpen={readerInformationOpen} onShowInformation={showInformationSidebar} onImageAiTarget={setImageAiTarget} citation={citation?.cardId===activeFile.card.id?citation:undefined} contents={workspaceFiles.contents} boards={libraryBoards} sidebarOpen={open&&!isMobile} onExpandSidebar={toggleSidebar} onChange={patch=>patchFileContent(activeFile.id,patch)} onRelatedContentChange={patchFileContent} onClose={closeContent} onOpenContent={openContent} onAddToBoard={homeBrowser.addToBoard} onEditMetadata={()=>homeBrowser.editContentMetadata(activeFile.id)} onPdfNoteChange={(source,id,note)=>updateRegistryPdfNote(source,id,note)}/> }
 <main data-canvas-ai={canvasAiVisible} data-card-toolbar-narrow={toolbarLayout.narrow} inert={!!reading} onDragOverCapture={aiAnswerDragOver} onDropCapture={dropAiAnswer} style={activePage!=='canvas'||atlasOpen||showBoards||libraryMode==='page'?{display:'none'}:undefined} className={`workspace ${showCanvasToolbar?'with-card-toolbar':''} ${libraryMode==='sidebar'?'with-library-sidebar':''} ${canvasAiDocked?'with-ai-sidebar':''} ${informationOpen?'with-pinned-card':''} ${informationOpen&&informationEntries.some(entry=>entry.card.kind==='pdf')?'with-pdf-panel':''} ${canvasAiDocked&&(citation||pinnedCard)?'with-source-panel':''}`} onDragEnter={e=>{if(Array.from(e.dataTransfer.types).includes('Files')){e.preventDefault();fileDragDepth.current++;setFileDrag(true);}}} onDragOver={e=>{if(Array.from(e.dataTransfer.types).some(t=>t==='Files'||t===libraryDragType)){e.preventDefault();e.dataTransfer.dropEffect='copy';}}} onDragLeave={e=>{if(Array.from(e.dataTransfer.types).includes('Files')){fileDragDepth.current--;if(fileDragDepth.current<=0)setFileDrag(false);}}} onDrop={e=>{const payload=e.dataTransfer.getData(libraryDragType);if(payload){e.preventDefault();setLibraryDragging(false);try{const {boardId,cardId}=JSON.parse(payload);const source=libraryBoards.find(b=>b.id===boardId)?.cards.find(c=>c.id===cardId)||workspaceFilesRef.current?.contents.find(content=>content.id===cardId)?.card;if(source){setPendingPaste({card:source,point:toWorld(local(e),readView())});}}catch{}return;}fileDragDepth.current=0;setFileDrag(false);if(e.defaultPrevented||!e.dataTransfer.files.length)return;e.preventDefault();importLocalFiles(Array.from(e.dataTransfer.files),importDestination(toWorld(local(e),readView())));}}><header className="board-header"><BoardHeading key={board.id} autoEdit={renameNewBoardId===board.id} onEditEnd={()=>setRenameNewBoardId(null)} title={board.title} showLogo={false} onExpandSidebar={toggleSidebar} onRename={title=>renameBoard(board.id,title)}/><div className="board-header-controls"><Tip side="bottom" label={flashlightOn?t("Flashlight · {level}/3 · Right-click / Esc to exit","手电筒 · {level}/3 · 右键 / Esc 退出",{level:flashlightLevel}):t("Flashlight", "手电筒")}><button className="flashlight-toggle" aria-label={t("Flashlight", "手电筒")} aria-pressed={flashlightOn&&flashlightAvailable} disabled={!flashlightAvailable} onClick={toggleFlashlight}><MaterialIcon name="flashlight"/></button></Tip><div className="header-actions"><Tip side="bottom" label={t('Show sidebar','显示侧边栏')}><button type="button" data-information-action="show" aria-label={t('Show sidebar','显示侧边栏')} aria-expanded={informationOpen} onClick={showInformationSidebar}><MaterialIcon name="home_storage"/></button></Tip><Tip side="bottom" label={t("Card Library", "卡片库")}><button type="button" aria-label={t("Card Library", "卡片库")} aria-expanded={libraryMode==='sidebar'} aria-pressed={libraryMode==='sidebar'} onClick={()=>{setAiMode('closed');setPinnedId(null);setCitation(null);setLibraryMode(mode=>mode==='sidebar'?null:'sidebar');}}><Icon name="headerLibrary"/></button></Tip><DropdownMenu><Tip side="bottom" label={t("Whiteboard actions", "画板操作")}><DropdownMenuTrigger aria-label={t("Whiteboard actions", "画板操作")}><Icon name="headerMore"/></DropdownMenuTrigger></Tip><DropdownMenuContent className="lumior-menu" align="end"><DropdownMenuItem onClick={fit}>{t("Fit all cards", "适应全部卡片")} <kbd>0</kbd></DropdownMenuItem><DropdownMenuItem onClick={undo} disabled={!historyState.undo}>{t("Undo", "撤销")} <kbd>{shortcut('⌘Z')}</kbd></DropdownMenuItem><DropdownMenuItem onClick={redo} disabled={!historyState.redo}>{t("Redo", "重做")} <kbd>{shortcut('⇧⌘Z')}</kbd></DropdownMenuItem><DropdownMenuSeparator/><DropdownMenuItem onClick={()=>{setFlashlightOn(false);setAiRecordsRequest(value=>value+1);}}>{t("AI records","AI 记录")}</DropdownMenuItem>{board.thesis&&<DropdownMenuItem onClick={()=>{closeFlashlight();setThesisDialogRequest(value=>value+1);}}>{t("Materials & history","资料与历史")}</DropdownMenuItem>}<DropdownMenuItem onClick={()=>setHelpOpen(true)}>{t("Keyboard shortcuts", "键盘快捷键")} <kbd>?</kbd></DropdownMenuItem><DropdownMenuSeparator/><DropdownMenuItem variant="destructive" disabled={!boardList.some(item=>item.id===board.id)} onClick={()=>deleteBoard(board.id)}>{t('Move to Trash','移入回收站')}</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div></div></header>
 <div className="canvas-top-toolbar-dock" data-toolbar-card-id={showSingleCardToolbar?toolbarCard?.id:undefined} style={showCanvasToolbar?undefined:{display:'none'}} onPointerDown={event=>event.stopPropagation()} onPointerUp={event=>event.stopPropagation()} onDoubleClick={event=>event.stopPropagation()}><div className="canvas-top-toolbar-surface"><div ref={setCardToolbarHost} className="canvas-top-toolbar-content">{showSelectionToolbar&&<CanvasSelectionToolbar key={board.id+':'+multi.join(',')} count={multi.length} compact={toolbarLayout.multiCompact} onNewChat={chatSelection} onArrange={arrangeSelection} onDuplicate={duplicateSelection} hasDatabase={board.cards.some(card=>multi.includes(card.id)&&isDatabaseCard(card))} onRemove={removeSelection} onRecycle={()=>recycleCanvasCards(selectedCanvasIds())}/>}</div></div></div>
 <div ref={canvasRef} data-document-drop-canvas={storageReady && activePage==='canvas' && !reading && !atlasOpen && !showBoards && libraryMode!=='page' && !flashlightOn ? '' : undefined} tabIndex={-1} onDragOverCapture={recentContentDragOver} onDropCapture={dropRecentContent} className={`canvas ${flashlightOn&&flashlightAvailable?'flashlight-active':''} ${sectionTool?'section-drawing':''} ${libraryDragging?'library-drop-target':''} ${multi.length>1?'multi-select':''} ${space?'panning':''} ${dragging?'dragging':''} ${connecting?'connecting':''}`} style={canvasGridStyle(view)} onPointerDownCapture={e=>{if(!e.currentTarget.contains(e.target as Node))return;if(isNoteEditorControl(e.target as Element)||(e.target as Element).closest('.canvas-selection-toolbar,.canvas-selection-menu,.connection-label'))return;const action=canvasPointerAction(e.button,flashlightOn&&flashlightAvailable);if(!action)return;if(action==='exit-flashlight'){e.preventDefault();e.stopPropagation();closeFlashlight();return;}startGesture(e,'pan');}} onContextMenuCapture={e=>{if(!e.currentTarget.contains(e.target as Node)||(e.target as Element).closest('.connection-label input'))return;e.preventDefault();e.stopPropagation();if(flashlightOn&&flashlightAvailable)closeFlashlight();}} onPointerDown={e=>{if(!e.currentTarget.contains(e.target as Node)||e.button!==0)return;if(sectionTool||e.target===e.currentTarget||(e.target as HTMLElement).classList.contains('world')){setSelectedSection(null);setSelected(null);setMulti([]);setEdgeSelected(null);setEditing(null);startGesture(e,sectionTool?'section':e.pointerType==='touch'?'pan':'select');}}} onPointerMove={move} onPointerLeave={()=>{canvasRef.current?.querySelectorAll<HTMLElement>(".connector>span").forEach(el=>{el.style.transform="none";if(el.parentElement)el.parentElement.style.opacity="";});}} onPointerUp={e=>end(e)} onPointerCancel={e=>end(e,true)} onLostPointerCapture={e=>{if(gesture.current?.type==='connect'||gesture.current?.type==='pan'||gesture.current?.type==='section-resize'||gesture.current?.resizeCorner)end(e,true);}} onDoubleClick={e=>{if(sectionTool||flashlightOn)return;if(e.target===e.currentTarget||(e.target as HTMLElement).classList.contains('world'))createCard(toWorld(local(e),view));}}>
 <div className={`world ${flashlightOn&&flashlightAvailable?'flashlight-reading':''}`} inert={flashlightOn&&flashlightAvailable} style={{transform:`translate(${view.x}px,${view.y}px) scale(${view.zoom})`,'--canvas-zoom':view.zoom,'--inverse-zoom':1/view.zoom} as CSSProperties}>
 {board.sections?.map(section=><section key={section.id} className={`canvas-section ${selectedSection===section.id?'section-selected':''}`} data-section-id={section.id} onFocusCapture={()=>selectSection(section.id)} aria-label={section.title} style={{left:section.x,top:section.y,width:section.width,height:section.height,'--section-color':section.color} as CSSProperties}>{(['top','right','bottom','left'] as const).map(edge=><span key={edge} className="section-selection-edge" data-edge={edge} role="button" tabIndex={selectedSection===section.id?0:-1} aria-label={t('Resize {title} from {edge}', '调整 {title} 的{edge}边缘', {title:section.title,edge:t(edge,({top:'上',bottom:'下',left:'左',right:'右'} as const)[edge])})} onPointerDown={e=>startSectionResize(e,section.id,edge)} onKeyDown={e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();e.stopPropagation();const d=e.shiftKey?20:4;commit(b=>resizeSection(b,section.id,edge,e.key==='ArrowRight'?d:e.key==='ArrowLeft'?-d:0,e.key==='ArrowDown'?d:e.key==='ArrowUp'?-d:0));}}/>)}<SectionTitle aiOrganized={board.aiOperations?.some(item=>item.sections?.some(change=>change.id===section.id&&change.after))} section={section} zoom={view.zoom} editing={sectionEdit===section.id} name={sectionName} colorsOpen={sectionColorPicker===section.id} onMove={e=>startSectionMove(e,section.id)} onRename={()=>{setSectionColorPicker(null);setSectionName(section.title);setSectionEdit(section.id);}} onNameChange={setSectionName} onFinishRename={finishSectionName} onCancelRename={()=>setSectionEdit(null)} onToggleColors={()=>setSectionColorPicker(id=>id===section.id?null:section.id)} onCloseColors={()=>setSectionColorPicker(null)} onColorChange={color=>{if(color!==section.color)commit(b=>({...b,sections:b.sections?.map(s=>s.id===section.id?{...s,color}:s)}));setSectionColorPicker(null);}}/></section>)}
 {sectionDraft&&<div className="section-preview" style={{left:sectionDraft.x,top:sectionDraft.y,width:sectionDraft.width,height:sectionDraft.height}}/>}
 <svg className="connections" aria-label={t("Card connections", "卡片连线")}>{edgeLayouts.map(({edge,from,to,geometry})=><g key={edge.id}><path data-ai-edge-id={edge.id} d={geometry.path} style={{stroke:edge.color,strokeWidth:edge.label?3:undefined}} className={`edge ${edgeSelected===edge.id?'edge-selected':''}`}/>{connectionFeedback[edge.id]&&<g key={connectionFeedback[edge.id]} className="connection-success" onAnimationEnd={e=>{if(e.animationName==='connection-arrival')setConnectionFeedback(v=>{const next={...v};delete next[edge.id];return next;});}}><path d={geometry.path} pathLength={100} className="connection-glow"/><path d={geometry.path} pathLength={100} className="connection-light"/><circle cx={geometry.end.x} cy={geometry.end.y} r={4/view.zoom} className="connection-arrival"/></g>}<path data-ai-edge-id={edge.id+':hit'} d={geometry.path} className="edge-hit" role="button" tabIndex={0} aria-label={t("Connection from {from} to {to}. Select to add a label; press Delete to remove.","从 {from} 到 {to} 的连线。选中后可添加标签，按 Delete 删除。",{from:isDatabaseCard(from)?databases.find(database=>database.id===from.databaseRef?.databaseId)?.title||from.title:from.title,to:isDatabaseCard(to)?databases.find(database=>database.id===to.databaseRef?.databaseId)?.title||to.title:to.title})} onPointerDown={e=>e.stopPropagation()} onFocus={()=>selectEdge(edge.id)} onClick={e=>{e.stopPropagation();selectEdge(edge.id);}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();selectEdge(edge.id);}if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();e.stopPropagation();commit(b=>({...b,edges:b.edges.filter(x=>x.id!==edge.id)}));setEdgeSelected(null);}}}/></g>)}{wire&&board.cards.find(c=>c.id===wire.from)&&<path className="edge draft-edge" d={path(board.cards.find(c=>c.id===wire.from)!,board.cards.find(c=>c.id===wire.target)||wire.point)}/>}</svg>
 {edgeLayouts.map(({edge,geometry})=><ConnectionLabel key={`${board.id}:${edge.id}`} edge={edge} point={geometry.midpoint} zoom={view.zoom} selected={edgeSelected===edge.id} onSelect={()=>selectEdge(edge.id)} onChange={label=>{if(boardRef.current.id===board.id)commit(b=>updateConnectionLabel(b,edge.id,label));}}/>)}

 {board.cards.map(card=><CanvasCard aiChange={boardNoteChangePreview(board,card)} onResolveAiChange={async accept=>{setEditing(null);await resolveBoardNoteChange(board,card,accept,()=>boardRef.current,patch=>updateCard(card.id,patch),commit);await saveWorkspace();}} thesisLabel={thesisCardLabel(board,card.id)} thesisImportant={!!thesisArtifactForCard(board,card.id)} thesisNeedsReview={!!thesisArtifactForCard(board,card.id)?.[1].needsReview} originLabel={board.aiOperations?.some(item=>item.cards.some(proof=>proof.id===card.id))?t('AI created','AI 生成'):undefined} newNote={noteMotion.enteringIds.has(card.id)} onRevealComplete={()=>noteMotion.complete(card.id)} onLeave={()=>noteMotion.leaveCard(card.id)} noteFitLimits={noteFitLimits} videoSuspended={activePage!=='canvas'||atlasOpen||flashlightOn&&flashlightAvailable||!!readId||!!pinnedId||!!citation||showBoards||libraryMode==='page'} referenceLocations={card.kind==='text'?emptyCardReferences:cardReferences.get(cardIdentity(card))||emptyCardReferences} currentBoardId={board.id} onReference={locateStoredFile} key={card.id} card={card} databases={isDatabaseCard(card)?databases:undefined} multipleSelection={multi.length>1} toolbarHost={showSingleCardToolbar&&toolbarCard?.id===card.id?cardToolbarHost:null} toolbarCompact={toolbarLayout.compact} selected={selected===card.id||multi.includes(card.id)} editing={editing===card.id} linking={researchFocus===card.id||wire?.target===card.id||!!connecting&&connecting!==card.id} onMeasure={measure} onSelect={()=>{setSelectedSection(null);if(connecting&&connecting!==card.id)addEdge(connecting,card.id);if(!multi.includes(card.id))setMulti([]);setSelected(card.id);setEdgeSelected(null);if(editing!==card.id)setEditing(null);}} onGesture={(e,type)=>startGesture(e,type,card)} onEdit={v=>{if(card.kind==='database')return;if(card.kind==='pdf'||card.kind==='video'){if(v)act(card,'read');return;}setEditing(v?card.id:null);setSelected(card.id);}} onChange={patch=>updateCard(card.id,patch)} onAction={action=>act(card,action)}/>)}
 {pendingAiCard?.boardId===board.id&&<AiGeneratingCard pending={pendingAiCard}/>}
 {showMultiSelection&&multiBounds&&<div className="canvas-selection-frame" data-selected-count={multi.length} aria-hidden="true" style={{left:multiBounds.x-16/view.zoom,top:multiBounds.y-32/view.zoom,width:multiBounds.width+32/view.zoom,height:multiBounds.height+48/view.zoom}}>{(['top','right','bottom','left'] as const).map(edge=><span key={edge} className="selection-frame-edge" data-edge={edge} onPointerDown={e=>{const first=board.cards.find(card=>multi.includes(card.id));if(first)startGesture(e,'move',first);}}/>)}</div>}
 </div>{marquee&&<div className="selection-marquee" style={{left:marquee.x,top:marquee.y,width:marquee.width,height:marquee.height}}/>}</div>
 {connectionMenu&&<DropdownMenu open onOpenChange={v=>{if(!v)setConnectionMenu(null);}}><DropdownMenuTrigger className="connection-menu-anchor" style={{position:'absolute',left:connectionMenu.point.x,top:connectionMenu.point.y,width:1,height:1,opacity:0}} aria-label={t("Connection options", "连线选项")}/><DropdownMenuContent className="lumior-menu" side="right" align="start" sideOffset={16}>{(['note'] as const).map(kind=><DropdownMenuItem key={kind} onClick={()=>{const from=boardRef.current.cards.find(c=>c.id===connectionMenu.from);if(!from)return;const w=toWorld(connectionMenu.point,readView());const id=createCard({x:w.x+(w.x<from.x+from.width/2?-220:220),y:w.y},kind);addEdge(from.id,id);setConnectionMenu(null);}}><Plus size={18}/>{t("New note card", "新建笔记卡")}</DropdownMenuItem>)}<DropdownMenuItem onClick={()=>{setConnecting(connectionMenu.from);setConnectionMenu(null);}}><Link2 size={18}/>{t("Connect to an existing card", "连接到已有卡片")}</DropdownMenuItem></DropdownMenuContent></DropdownMenu>}
 <div className="canvas-tools"><DropdownMenu><DropdownMenuTrigger className="add-button" aria-label={t("Add to whiteboard", "添加到画板")}><Icon name="toolPlus"/></DropdownMenuTrigger><DropdownMenuContent className="lumior-menu create-menu" side="right" sideOffset={12}><DropdownMenuItem onClick={()=>createCard()}><Icon name="note"/><span>{t("Note card", "笔记卡")}<small>{t("Capture your thoughts and insights", "记录你的想法与见解")}</small></span><kbd>N</kbd></DropdownMenuItem><DropdownMenuItem onClick={()=>{setEditing(null);setDatabasePicker({boardId:boardRef.current.id,point:toWorld(center(),readView())});}}><Table2 size={18}/><span>{t("Linked database", "关联多维表")}<small>{t("Preview a database and expand to edit", "预览多维表，展开后编辑")}</small></span></DropdownMenuItem><DropdownMenuItem onClick={()=>openUpload("image")}><ImageIcon/><span>{t("Image card", "图片卡")}<small>{t("Add an image to your whiteboard", "添加图片到画板")}</small></span></DropdownMenuItem><DropdownMenuItem onClick={()=>openUpload("pdf")}><img className="icon" src="/assets/pdf-ui/pdf.svg" alt=""/><span>{t("PDF card", "PDF 卡")}<small>{t("Read and annotate a PDF", "阅读和批注 PDF")}</small></span></DropdownMenuItem><DropdownMenuItem onClick={()=>openUpload("video")}><VideoIcon name="video-type"/><span>{t("Video card", "视频卡")}<small>{t("Add a video link or a local file", "添加视频网址或本地文件")}</small></span></DropdownMenuItem></DropdownMenuContent></DropdownMenu><Tip label={t("Import files", "导入文件")}><button aria-label={t("Import files", "导入文件")} onClick={()=>openUpload()}><Icon name="upload"/></button></Tip><Tip label={t("Add text · T", "添加文本 · T")}><button aria-label={t("Add text", "添加文本")} onClick={()=>createCard(undefined,'text')}><MaterialIcon name="text_fields"/></button></Tip><SectionHelp><button aria-label={t("Create section", "创建分区")} aria-pressed={sectionTool} onClick={toggleSectionTool}><SectionIcon/></button></SectionHelp><Tip label={shortcut(t("Search whiteboard · ⌘F", "搜索画板 · ⌘F"))}><button data-canvas-action="search" aria-label={t("Search cards", "搜索卡片")} onClick={()=>setSearchOpen(true)}><Icon name="toolSearch"/></button></Tip></div>
 <div className="canvas-bottom-controls"><div className="zoom"><button aria-label={t("Zoom out", "缩小")} onClick={()=>zoom(1/CANVAS_ZOOM_STEP)}><img src="/assets/board-chrome/zoom-out.svg" alt="" width="16" height="16"/></button><Tip label={t("Reset zoom · 100%", "重置缩放 · 100%")}><button className="zoom-reset" aria-label={t("Reset zoom to 100%", "重置缩放为 100%")} onClick={()=>setView(v=>zoomAt(v,center(),CANVAS_ZOOM_BASE))}>{canvasZoomPercent(view.zoom)}%</button></Tip><button aria-label={t("Zoom in", "放大")} onClick={()=>zoom(CANVAS_ZOOM_STEP)}><img src="/assets/board-chrome/zoom-in.svg" alt="" width="16" height="16"/></button></div></div>
 <CanvasFlashlight enabled={flashlightOn&&flashlightAvailable} level={flashlightLevel} surfaceRef={canvasRef} onClose={closeFlashlight}/>
 <div hidden={canvasAiVisible&&!flashlightOn&&!connecting&&!space} className={`canvas-hint ${flashlightOn&&flashlightAvailable?'flashlight-hint':''}`}>{flashlightOn&&flashlightAvailable?t("Light {level}/3 · Left-click to change · Drag to pan · Right-click / Esc to exit","光照 {level}/3 · 左键切换 · 拖动平移 · 右键 / Esc 退出",{level:flashlightLevel}):connecting?t("Choose a card to connect · Esc to cancel", "选择卡片连接 · Esc 取消"):space?t("Drag to pan", "拖动平移"):selected?(board.cards.find(card=>card.id===selected)?.kind==='image'||board.cards.find(card=>card.id===selected)?.kind==='database'?t("Expand to view · Hold and drag to move", "展开查看 · 按住拖动以移动"):t("Click to edit · Hold and drag to move", "点击编辑 · 按住拖动以移动")):t("Drag to select · Right drag to pan", "拖动框选 · 右键拖动平移")}<button aria-label={t("Keyboard shortcuts", "键盘快捷键")} onClick={()=>setHelpOpen(true)}>?</button></div>
 {fileDrag&&<div className="file-drop-overlay"><Upload size={36}/><strong>{t("Drop files to create cards", "拖放文件以创建卡片")}</strong><span>{t("Import locally and arrange cards · Images · Video · DOCX · PDF · TXT · Markdown", "本地导入并自动排列 · 图片 · 视频 · DOCX · PDF · TXT · Markdown")}</span></div>}
 {(fileImports>0||notice)&&<output className="notice" aria-live="polite">{fileImports>0?(fileImportProgress?t("Importing files {current} / {total}…","正在导入文件 {current} / {total}…",{current:Math.min(fileImportProgress.completed+1,fileImportProgress.total),total:fileImportProgress.total}):t("Importing files…","正在导入文件…")):shortcut(translateSystemMessage(notice))}</output>}
 </main>
 <Dialog open={downloadError} onOpenChange={setDownloadError}><DialogContent><DialogTitle>{t('Download unavailable','暂时无法下载')}</DialogTitle><DialogDescription>{t('Could not read the original attachment. Check that the file still exists and try again.','无法读取原始附件，请检查文件是否仍然存在后重试。')}</DialogDescription></DialogContent></Dialog>
 {libraryMode==='page'?<CardLibrary onDropCard={(card,point)=>{const r=canvasRef.current?.getBoundingClientRect();if(r&&point.clientX>=r.left&&point.clientX<=r.right&&point.clientY>=r.top&&point.clientY<=r.bottom)setPendingPaste({card,point:toWorld(local(point),readView())});}} onDragState={setLibraryDragging} mode="page" contentCards={workspaceFiles.contents.filter(content=>content.role!=='text').map(content=>content.card)} onOpenContent={openContent} boards={libraryBoards} currentBoardId={board.id} onClose={()=>setLibraryMode(null)} onAdd={libraryAdd} onLocate={libraryLocate} onClean={()=>{const ids=board.cards.filter(c=>emptyLibraryCard(c)&&!thesisArtifactForCard(board,c.id)).map(c=>c.id);if(ids.length)commit(b=>removeCards(b,ids));return ids.length;}} onUndoClean={undo}/>:<CardSideDrawer className="canvas-library-panel" panel={libraryMode==='sidebar'?sidebarLibraryPanel:null} scope={`${board.id}:${activePage}:${reading?.id||'canvas'}`}>{()=><CardLibrary onDropCard={(card,point)=>{const r=canvasRef.current?.getBoundingClientRect();if(r&&point.clientX>=r.left&&point.clientX<=r.right&&point.clientY>=r.top&&point.clientY<=r.bottom)setPendingPaste({card,point:toWorld(local(point),readView())});}} onDragState={setLibraryDragging} mode="sidebar" contentCards={workspaceFiles.contents.filter(content=>content.role!=='text').map(content=>content.card)} onOpenContent={openContent} boards={libraryBoards} currentBoardId={board.id} onClose={()=>setLibraryMode(null)} onAdd={libraryAdd} onLocate={libraryLocate} onClean={()=>{const ids=board.cards.filter(c=>emptyLibraryCard(c)&&!thesisArtifactForCard(board,c.id)).map(c=>c.id);if(ids.length)commit(b=>removeCards(b,ids));return ids.length;}} onUndoClean={undo}/>}</CardSideDrawer>}
 <Dialog open={!!pendingPaste} onOpenChange={v=>{if(!v)setPendingPaste(null);}}><DialogContent className="library-copy-dialog"><DialogTitle>{t("Add to current whiteboard", "添加到当前画板")}</DialogTitle><DialogDescription>{pendingPaste?.card.title}</DialogDescription><div className="library-copy-options"><button onClick={()=>finishPaste(false)}><strong>{t("Duplicate as new card", "复制为新卡")}</strong><small>{t("Edit independently without changing the original card", "独立编辑，不会改变原卡片")}</small></button><button onClick={()=>finishPaste(true)}><strong>{t("Sync pasted card", "同步原卡")}</strong><small>{t("Share content; each whiteboard keeps its own position and size", "共享内容，各画板保留独立的位置与尺寸")}</small></button></div></DialogContent></Dialog>
 <input ref={obsidianFolderInput} type="file" hidden multiple {...{webkitdirectory:''}} aria-label={t('Choose Obsidian vault folder','选择 Obsidian 笔记库文件夹')} onChange={event=>{const files=Array.from(event.target.files||[]);event.target.value='';importObsidian(files,'folder');}}/>
 <input ref={obsidianZipInput} type="file" hidden accept=".zip,application/zip" aria-label={t('Choose Obsidian vault ZIP','选择 Obsidian 笔记库 ZIP')} onChange={event=>{const files=Array.from(event.target.files||[]);event.target.value='';importObsidian(files,'zip');}}/>
 <Dialog open={!!obsidianReport} onOpenChange={open=>{if(!open)setObsidianReport(null);}}><DialogContent className="workspace-file-dialog"><DialogTitle>{t('Obsidian import complete','Obsidian 导入完成')}</DialogTitle><DialogDescription>{t('Imported {notes} notes and {attachments} attachments. Skipped {skipped} configuration or unsupported files.','已导入 {notes} 篇笔记、{attachments} 个附件，跳过 {skipped} 个配置或不支持的文件。',{notes:obsidianReport?.notes||0,attachments:obsidianReport?.attachments||0,skipped:obsidianReport?.skipped||0})}</DialogDescription><p className="workspace-file-import-help">{t('Original Markdown is attached to each note. Note embeds and heading/block links open the whole note.','每篇笔记附有原始 Markdown。笔记嵌入及标题、段落链接打开整篇笔记。')}</p>{!!obsidianReport?.warnings.length&&<div className="obsidian-import-warnings"><p>{t('Review these items:','以下内容需要核对：')}</p><ul>{obsidianReport.warnings.map((warning,index)=><li key={index}><strong>{warning.path}</strong><span>{warning.message}</span></li>)}</ul></div>}<div className="workspace-file-dialog-actions"><button type="button" onClick={()=>setObsidianReport(null)}>{t('Done','完成')}</button></div></DialogContent></Dialog>
 <input ref={homeFileInput} type="file" hidden multiple accept=".docx,.pdf,.txt,.md,.png,.jpg,.jpeg,.webp,.gif,.mp4,.webm,.mov" aria-label={t('Import into folder','导入到文件夹')} onChange={event=>{const files=Array.from(event.target.files||[]);event.target.value='';importHomeFiles(files,homeImportFolder.current);}}/>
 <input ref={fileInput} type="file" hidden multiple aria-label={t("Choose local files","选择本地文件")} onChange={event=>{const files=Array.from(event.target.files||[]),target=filePickerTarget.current;event.target.value="";filePickerTarget.current=null;if(target)importLocalFiles(files,target,target.kind);}}/>
 <FileUpload onBusyChange={setDocumentImporting} open={uploadOpen} onOpenChange={setUploadOpen} onChooseFiles={()=>{setUploadOpen(false);chooseLocalFiles("video",uploadTarget||importDestination());}} onImport={card=>{addImportedCard(card,0,uploadTarget?.point,uploadTarget?.boardId);flash(t("Video card created · ⌘Z to undo","已创建视频卡 · ⌘Z 撤销"));}}/>
 <AiPanel onOpenThesisCard={id=>{const card=boardRef.current.cards.find(c=>c.id===id);if(card){focusCard(card);setEditing(id);}}} thesisBoard={!readerCard?board:undefined} thesisDialogRequest={thesisDialogRequest} onThesisChange={async change=>{const target=board.id;if(boardRef.current.id!==target)throw new Error('画板已切换，请返回原画板继续。');const before=boardRef.current;const next=change(before);if(next.id!==target)throw new Error('论文不能写入另一张画板。');commit(()=>next);const added=next.cards.find(c=>!before.cards.some(old=>old.id===c.id));if(added)scheduleBoardView(()=>focusCard(added),target);await saveWorkspace();return boardRef.current;}} onReadingCards={aiCanvasFeedback.readCards} layoutSections={board.sections} onGenerationChange={changeAiGeneration} recordsRequest={aiRecordsRequest} operations={board.aiOperations||[]} operationStatuses={Object.fromEntries((board.aiOperations||[]).map(item=>[item.id,aiOperationStatus(board,item,savedBoards.current)]))} onUndoOperation={async id=>{const next=undoAiOperation(boardRef.current,id,savedBoards.current);if(next!==boardRef.current){aiCanvasFeedback.prepareMotion();commit(()=>next);setSelected(null);setMulti([]);setEditing(null);}await saveWorkspace();}} selectedCardIds={multi.length?multi:selected?[selected]:[]} onImport={()=>openUpload()} canvas={!readerCard} visible={aiVisible} onCanvasDockChange={setCanvasAiDocked} onCanvasReveal={revealCanvasAiReferences} onHoverSource={setResearchFocus} board={aiActionBoard} onApplyBoardActions={applyAgentActions} boardId={aiScope.id} boardTitle={aiScope.title} {...aiPresentation} portalTarget={aiPresentation.expandedImage?imageAiTarget:null} key={'ai:'+aiScope.id} onResearchFocus={setResearchFocus} onCitation={c=>{if(activeFile){setPinnedId(null);setAiMode('sidebar');setCitation(c);return;}if((reading?.kind==='image'&&!reading.pdfExcerpt)||expandedReading&&c.cardId!==reading!.id)setReadId(null);setPinnedId(null);if(readerCard)setAiMode('sidebar');setCitation(c);setMulti([]);setSelected(c.cardId);}} mode={readerAiMode} onMode={m=>setAiMode((activeFile||expandedReading||(reading?.kind==='image'&&!reading.pdfExcerpt))&&m!=='closed'?'sidebar':m)} request={aiRequest} cards={aiScope.cards} onDropSelection={(title,body,point,blocks)=>placeAiAnswer({title,body,blocks},{clientX:point.x,clientY:point.y})} onCreateCard={(title,body,blocks)=>{if(activeFile){saveReaderAnswer(title,body,blocks);return;}createCard(undefined,'note',{title,body,blocks});flash(t("Answer saved as a note card", "已将回答保存为笔记卡"));}}/>
 <CardSideDrawer panel={sidePanel} className={sidePanel?.type==='information'?'information-drawer':''} scope={`${activePage}:${libraryMode||'none'}`}>{panel=>panel.type==='citation'?<ResearchSource key={'citation:'+panel.card.id} onTranslate={()=>openTranslation(panel.card.id)} card={panel.card} citation={panel.citation} onClose={()=>setCitation(null)}/>:<InformationSidebar onCanvasDrop={placeAiAnswer} entries={informationEntries} allBoards={informationBoards} activeEntryKey={informationFocus?.key} onClose={()=>setPinnedId(null)} onRemove={key=>setInformationRefs(previous=>removeInformationSidebarCard(previous,key))} onAdd={addSidebarCard} onChange={updateSidebarCard} onExpand={expandSidebarCard} onExpandTranslate={(ownerId,cardId)=>{expandSidebarCard(ownerId,cardId);setTranslationId(cardId);}} onVideoChange={updateSidebarVideo} onNoteChange={(ownerId,cardId,markId,note)=>{const source=ownerId===workspaceContentSidebarId?workspaceFilesRef.current?.contents.find(item=>item.card.id===cardId)?.card:savedBoards.current.find(item=>item.id===ownerId)?.cards.find(card=>card.id===cardId);if(source){if(ownerId===workspaceContentSidebarId)updateRegistryPdfNote(source,markId,note);else updatePdfNote(source,markId,note);}}}/>}</CardSideDrawer>


 {databasePicker&&<CanvasDatabasePicker key={`${databasePicker.databaseId||'pick'}:${databasePicker.boardId||''}`} databases={databases} boards={boardList} databaseId={databasePicker.databaseId} viewId={databasePicker.viewId} boardId={databasePicker.boardId} onClose={()=>setDatabasePicker(null)} onCreateDatabase={newDatabase} onConfirm={(databaseId,viewId,targetBoardId)=>{const source=databases.find(item=>item.id===databaseId),target=savedBoards.current.find(item=>item.id===targetBoardId);if(!source||!target)return;const point=targetBoardId===boardRef.current.id?(databasePicker.point||toWorld(center(),readView())):{x:320,y:240};const added=createDatabaseCard(source,{x:point.x-240,y:point.y-160},viewId);if(target.id===boardRef.current.id)commit(current=>({...current,cards:[...current.cards,added]}));else installFileBoards(savedBoards.current.map(item=>item.id===target.id?{...item,cards:[...item.cards,added]}:item));setDatabasePicker(null);setMulti([]);setEdgeSelected(null);setSelectedSection(null);setSelected(added.id);setEditing(null);if(activePage!=='canvas'||target.id!==boardRef.current.id){selectTab(target.id);scheduleBoardView(()=>focusCard(added),target.id);}flash(t('Linked database added to whiteboard','已将关联多维表添加到画板'));}}/>}
 {expandedDatabaseCard&&expandedDatabase&&<CanvasDatabaseOverlay key={`${expandedDatabaseCard.boardId}:${expandedDatabaseCard.cardId}`} database={expandedDatabase} initialViewId={expandedDatabaseReference?.databaseRef?.viewId} onUpdate={updateDatabase} onUpload={uploadDatabaseFiles} saveStatus={saveStatus} onClose={()=>setExpandedDatabaseCard(null)}/>}
 <Dialog open={searchOpen} onOpenChange={v=>{setSearchOpen(v);if(!v)setQuery('');}}><DialogContent className="search-dialog"><DialogTitle>{t("Search this whiteboard", "搜索此画板")}</DialogTitle><DialogDescription>{t("Find a thought and return to its place.", "找到想法，回到它的位置。")}</DialogDescription><input autoFocus className="search-input" aria-label={t("Search cards by title or content", "按标题或内容搜索卡片")} placeholder={t("Find a card…", "查找卡片…")} value={query} onChange={e=>setQuery(e.target.value)}/><div className="search-results">{filtered.length?filtered.map(card=><button key={card.id} onClick={()=>{setSearchOpen(false);setQuery('');focusCard(card);}}><Icon name={card.kind==='text'?'text':'note'}/><span><strong>{card.title}</strong><small>{card.body.slice(0,150)||t('Empty note','空笔记')}</small></span></button>):<p className="empty-search">{t("No matching cards. Try a different word.", "没有匹配的卡片，试试其他关键词。")}</p>}</div></DialogContent></Dialog>
 <GlobalCardSearch open={globalSearchOpen} onOpenChange={setGlobalSearchOpen} boards={libraryBoards} files={workspaceFiles} onLocate={locateGlobalCard} onOpenEntry={openFileEntry} onOpenFolder={homeBrowser.openFolder}/>
 <RecycleBin open={recycleOpen} onOpenChange={setRecycleOpen} entries={deletedBoards} onRestore={restoreBoard} contentEntries={workspaceFiles.recycledContents} onRestoreContent={restoreFileContent}/></div>{reading&&(reading.kind==='video'?<ExpandedVideo key={`${board.id}:${reading.id}`} moreActions={readingMoreActions} sidebarOpen={open&&!isMobile} onExpandSidebar={toggleSidebar} card={reading} onChange={(patch,expectedVideo)=>updateVideoCaptions(board.id,reading.id,patch,expectedVideo)} time={citation?.cardId===reading.id?citation.time:undefined} focusRequest={citation?.cardId===reading.id?citation:undefined} aiOpen={aiMode!=='closed'} onAi={()=>{if(aiMode==='closed'){setCitation(null);openAi(reading.id);}else setAiMode('closed');}} infoSidebarOpen={informationOpen} onPin={showInformationSidebar} onClose={()=>setReadId(null)}/>:reading.kind==='pdf'?<ExpandedPdf key={`${board.id}:${reading.id}`} moreActions={readingMoreActions} initialTranslation={translationId===reading.id} onTranslationCreated={imported=>addTranslationCard(imported,reading,board.id)} page={citation?.cardId===reading.id?citation.page:undefined} focusRequest={citation?.cardId===reading.id?citation:undefined} card={reading} board={board} onCardChange={updateCard} cards={libraryBoards.flatMap(b=>b.cards)} sidebarOpen={open&&!isMobile} onExpandSidebar={toggleSidebar} aiOpen={aiMode!=='closed'} onAi={()=>{if(aiMode==='closed'){setCitation(null);openAi(reading.id);}else setAiMode('closed');}} infoSidebarOpen={informationOpen} onPin={showInformationSidebar} onClose={()=>{setReadId(null);setTranslationId(null);}} onNoteChange={(id,note)=>updatePdfNote(reading,id,note)}/>:reading.kind==='image'&&!reading.pdfExcerpt?<ImageLightbox key={`${board.id}:${reading.id}`} moreActions={readingMoreActions} card={reading} onChange={patch=>updateCard(reading.id,patch)} onClose={()=>setReadId(null)} aiOpen={aiMode!=='closed'} onAi={()=>{if(aiMode==='closed'){setCitation(null);openAi(reading.id);}else setAiMode('closed');}} onAiTarget={setImageAiTarget}/>:<ExpandedNote key={`${board.id}:${reading.id}`} moreActions={readingMoreActions} card={reading} onChange={patch=>updateCard(reading.id,patch)} aiOpen={aiMode!=='closed'} onAi={()=>{if(aiMode==='closed'){setCitation(null);openAi(reading.id);}else setAiMode('closed');}} infoSidebarOpen={informationOpen} onPin={showInformationSidebar} onClose={()=>setReadId(null)}/>)}


 <Dialog open={!!deleteDatabaseId} onOpenChange={value=>{if(!value)setDeleteDatabaseId(null);}}><DialogContent className="database-dialog"><DialogTitle>{t('Delete “{title}”?','删除“{title}”？',{title:databases.find(database=>database.id===deleteDatabaseId)?.title||''})}</DialogTitle><DialogDescription>{t('This database and all its records will be permanently deleted. Knowledge cards are unaffected.','此多维表及其中的全部记录将永久删除。知识卡片不受影响。')}</DialogDescription><div className="database-dialog-actions"><button onClick={()=>setDeleteDatabaseId(null)}>{t('Cancel','取消')}</button><button className="database-danger" onClick={confirmDeleteDatabase}>{t('Delete database','删除多维表')}</button></div></DialogContent></Dialog>
 <Dialog open={helpOpen} onOpenChange={setHelpOpen}><DialogContent className="help-dialog"><DialogTitle>{t("Make room for your thinking", "为思考留出空间")}</DialogTitle><DialogDescription>{t("Whiteboard controls", "画板控制")}</DialogDescription><dl>{[['Paste an image',platform?'⌘V':'⌘V / Ctrl+V'],['Copy / cut image','⌘C / ⌘X'],['View selected image','Expand button / Enter'],['Close expanded image','Click backdrop / Esc'],['Create a note','Double-click / N'],['Create a section','A'],['Add text','T'],['Resize a section','Drag any section edge'],['Select multiple cards','Drag on empty canvas'],['Move a card','Drag card before editing'],['Edit a card','Click title or text'],['Connect cards','Drag edge handle'],['Resize a card','Drag bottom-right corner'],['Pan canvas','Right drag / Space + drag / Middle mouse'],['Flashlight brightness','Left click · 3 levels'],['Exit flashlight','Right click / Esc'],['Zoom','Pinch / ⌘ + wheel / + −'],['Fit all cards','0'],['Search','⌘F'],['Search all cards','⌘K'],['Duplicate selected card','⌘D'],['Undo / Redo','⌘Z / ⇧⌘Z'],['Delete selected card or line','Delete'],['Toggle sidebar','⌘B']].map(([label,key])=><div key={label}><dt>{t(label,shortcutChinese[label]||label)}</dt><dd>{shortcut(t(key,shortcutChinese[key]||key))}</dd></div>)}</dl><p className="session-note">{t("Whiteboards are saved in this browser. Uploaded images, PDFs and annotations are saved locally too.", "画板保存在此浏览器，上传的图片、PDF 和批注也保存在本机。")}</p></DialogContent></Dialog>
 <DataSettings boardCount={boardList.length} databaseCount={databases.length} cardCount={savedBoards.current.reduce((sum,item)=>sum+(item.id===board.id?board.cards.length:item.cards.length),0)} recycledCount={deletedBoards.length} open={settingsOpen} onOpenChange={setSettingsOpen} status={saveStatus} error={saveError} onExport={exportBackup} onRestore={restoreBackup} onExportDirectory={exportDirectoryBackup} onRestoreDirectory={restoreBackup} onLoadStorage={loadStorage} onCleanStorage={cleanStorage} onLocateFile={locateStoredFile} importing={documentImporting||fileImports>0}/>
 {atlasOpen&&<MemoryAtlasPage boards={atlasBoards} activeBoardId={board.id} sidebarOpen={open&&!isMobile} onExpandSidebar={toggleSidebar}
  onBeginEditMemory={beginMemoryEdit} onEditMemory={editMemory}
  onClose={()=>navigate('canvas')}
  onLocate={(boardId,cardId)=>{navigate('canvas');locateStoredFile(boardId,cardId);}}/>}
 </div></div></div></div><DesktopUpdateNotice/><WorkspaceLoading ready={storageReady} error={!storageReady&&saveStatus==='error'?(saveError||t('Please reopen the page and try again.','请重新打开页面后再试。')):undefined} onRetry={()=>location.reload()}/>
 </PdfAnnotationsProvider></TabReadingSessionProvider></NoteSourceProvider>;
}
export default function Home(){return <TooltipProvider delay={400}><SidebarProvider style={{'--sidebar-width':'280px'} as CSSProperties}><Workspace/></SidebarProvider></TooltipProvider>}
