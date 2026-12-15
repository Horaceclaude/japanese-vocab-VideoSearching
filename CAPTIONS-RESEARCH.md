# What the captions page learned from other sites

The starting point was HappyScribe's Japanese to English subtitle generator
(https://www.happyscribe.com/subtitle-generator/japanese-to-english-subtitles). Around it, 130 related
sites and tools were looked at: subtitle generators and editors, subtitle converters, transcript
downloaders, dual-subtitle language apps, Japanese immersion and sentence-mining tools, dictation and
shadowing trainers, and published subtitle style guides. The research was done with web searches in
December 2026; features are as the sites describe them.

A second round looked at 110 more: video translation and AI dubbing services, live translation
services, browser extensions that translate videos, and the open-source projects and models behind
them (sites 131 to 240 below). Where a project's code or model is open and can run in a browser, the
page uses it; where it needs a server, a paid account or a GPU, the idea was rebuilt in the page's own
code instead.

Everything adopted runs in the browser, so the page still works as a plain static site with no server,
and it does not need Claude or any account.

## What was adopted, and where it came from

| On the captions page | Learned from |
| --- | --- |
| **Edit mode**: change the Japanese and every translation, nudge start and end by 0.1 s, set a time to "now", split a line at the cursor, merge with the next line, add and delete lines, undo | HappyScribe subtitle editor, Subtitle Edit, Kapwing, VEED, Flixier, SubPlayer, WaveSpeed SRT editor |
| **Shift times** for all lines, or from one line on | HappyScribe sync tools, Subtitle Tools resync, BibiGPT shifter, Maestra sync, WaveSpeed sync |
| **Find and replace** across the Japanese and the translations | HappyScribe "Find" (fix the same mistake everywhere), Subtitle Edit |
| **Glossary**: fixed spellings for names and terms, applied to every line as it arrives | HappyScribe custom glossaries, DeepL glossaries, Maestra, Rask |
| **Line checks**: reading speed (characters per second), characters per line, too short, too long, overlapping, with a preset for Netflix's Japanese rules and one for learners | Netflix Japanese timed text style guide (13 characters per line, 2 lines, 4 characters per second), HappyScribe guidelines and sync panel, 3Play Media, Subtitle Edit |
| **Split long lines** in one go | HappyScribe "max characters per line", Subtitle Edit "break long lines" |
| **Downloads**: SRT, WebVTT, ASS (two styles, Japanese above the translation), plain text, text without times, CSV, JSON, Word (.doc), and a print view with furigana for PDF | HappyScribe (SRT, VTT, STL, TXT, DOCX, PDF, HTML, JSON, CSV…), Kapwing, VEED, Convertico, EditingTools.io, Subtitle Tools, DownSub |
| **Two lines per subtitle** when downloading, broken at a natural place | Netflix style guide, HappyScribe line settings |
| **Anki deck** (sentence, furigana, translations, link back to the moment in the video) for all lines or saved lines | subs2srs, asbplayer, mpvacious, yt2srs, Animebook Anki Export, Language Reactor, Migaku, Jiten |
| **Video with the captions burned in** (files and links the page can read) | HappyScribe "MP4 with embedded subtitles", Kapwing, VEED, CapCut, Clideo, Ezgif, HandBrake |
| **Caption style**: font, colours, box or outline, box darkness, top or bottom | HappyScribe styling, VEED, Kapwing, CapCut, Submagic, Netflix, YouTube caption settings |
| **Auto-pause** after each line | Language Reactor, Trancy, Lingopie, Animelon, asbplayer |
| **Repeat a line** (loop) and **playback speed** | Language Reactor, Trancy, YouGlish, Lingopie, Kage, Yabla |
| **Hide the translation until you tap it** | Language Reactor, Trancy, Lingopie, FluentU |
| **Dictation**: hear a line, type it, see what was right | Yabla Scribe, FluentU, DailyDictation, 7ESL, Dictize, Agenda Web, ManyThings |
| **Shadowing**: record yourself after a line and play both | Kage Japanese Shadowing, kotomo, Lingopie |
| **Saved lines** with Anki and text export | Language Reactor saved items, Migaku, Trancy, Lingopie, asbplayer |
| **Words in this video** with reading, meaning and JLPT level from the site's own dictionary, linked to the word search | Jiten, Migaku, Language Reactor, Yomitan, Immersion Kit, VocabSieve, FluentU |
| **Share links** from Dropbox and Google Drive open as videos | Kapwing, VEED, Flixier ("import from Dropbox/Drive") |
| **Keyboard shortcuts list** | Language Reactor, asbplayer, mpvacious, YouTube |
| **Voice-over**: each line read aloud in the language you pick as the video plays, sped up a little to fit the line, with the video turned down while it speaks | HeyGen, Rask AI, ElevenLabs Dubbing, Speechify, Vozo, Dubverse, VoxSub, YouTube auto-dubbing, pyVideoTrans, VideoLingo (done with the voices already on the device, so it is free and private) |
| **Every language at once** as a .zip of SRT files, plus one file with all languages together | Rask AI, Maestra, HappyScribe, Kapwing, VEED, Media.io |
| **Edited lines are translated again** by themselves, while translations you typed are kept | VideoLingo, KrillinAI, Subtitle Edit, Rask AI proofreading |
| **Glossary applied to translations as they arrive** | VideoLingo terminology, KrillinAI, Rask AI, DeepL glossaries, Smartcat |
| **Line splitting by Netflix's Japanese rules** | VideoLingo (Netflix-standard subtitles), Netflix style guide |

Already on the page before this work: Japanese speech recognition in the browser, live captions,
translation into many languages at once, furigana, full screen with both languages, the transcript list,
subtitle file import, pasted YouTube transcripts, and links to the word search.

Not adopted: human proofreading (HappyScribe's paid 99% service), cloned voices and lip sync (HeyGen,
Rask, ElevenLabs, Vozo), avatar videos, team workspaces, translation by large language models with the
whole video as context (VideoLingo, KrillinAI), and anything else that needs a server, a GPU or an
account. Paid services' own models and code are not public, so nothing was copied from them; only
open-source code and models with licences that allow it are used, and they are listed under
"Open models and code" below.

## The sites

### Subtitle generators and video editors with subtitles

| # | Site | Notes |
| --- | --- | --- |
| 1 | HappyScribe (happyscribe.com) | Japanese to English subtitles; editor with sync panel (lines, characters per line, characters per second, duration, gap); glossaries; styling; burn-in; many export formats |
| 2 | Kapwing (kapwing.com) | Auto subtitles, translation, styling, burn-in, SRT/VTT/TXT |
| 3 | VEED (veed.io) | Subtitles, translation, styles, burn-in, import from cloud links |
| 4 | CapCut (capcut.com) | Auto captions, caption templates, subtitle converter |
| 5 | Flixier (flixier.com) | Subtitle generator, converter, SRT tools |
| 6 | EasySub | Japanese subtitle generator and translation |
| 7 | RecCloud | AI subtitles and translation |
| 8 | Wondershare DemoCreator | AI captions |
| 9 | Wondershare Filmora | Auto captions, subtitle download guides |
| 10 | Wondershare UniConverter | Subtitle editor and extractor |
| 11 | Descript | Transcript-first video editing |
| 12 | Riverside | Transcription and captions |
| 13 | Clipchamp | Auto captions |
| 14 | Submagic | Styled short-form captions |
| 15 | Zubtitle | Captions for social video |
| 16 | OpusClip | Captioned clips |
| 17 | InVideo | AI video with subtitles |
| 18 | HeyGen | Video translation and dubbing |
| 19 | Rask AI | Dubbing, subtitles, glossary |
| 20 | ElevenLabs | Dubbing |
| 21 | Maestra | Subtitles, sync tool, many formats |
| 22 | Sonix | Transcription and subtitles |
| 23 | Rev | Captions and transcripts |
| 24 | Notta | Transcription |
| 25 | GoTranscript | Human and AI transcripts |
| 26 | 3Play Media | Caption quality guides, AI dubbing comparisons |
| 27 | Subly | Subtitles and translation |
| 28 | FlexClip | Subtitle converter and editor |
| 29 | Reduct.video | Transcript-based editing |
| 30 | Pictory | Video translation |
| 31 | AI Studios (DeepBrain) | Subtitle translation |
| 32 | Vmeg | Subtitle translation |
| 33 | VexaScribe | Transcription |
| 34 | Oakgen | Subtitle tools |
| 35 | Movavi | Adding subtitles |
| 36 | Async | AI video translators |
| 37 | Unite.AI | Video translation tool reviews |
| 38 | Guideflow | Video translation software review |
| 39 | UniFab | Video translation comparison |
| 40 | OpenL | Video translator review |

### Subtitle editors, converters and sync tools

| # | Site | Notes |
| --- | --- | --- |
| 41 | Subtitle Edit | Split, merge, shift, break long lines, quality checks |
| 42 | SubPlayer | Web subtitle editor |
| 43 | subed | Subtitle editing mode for Emacs |
| 44 | WaveSpeed subtitle editor, converter and sync | Works on the device; shift by waveform; Shift_JIS files |
| 45 | Subtitle Tools (subtitletools.com) | Converter, shifter, partial resync |
| 46 | EditingTools.io | ASS, DFXP, STL, SUB, TTML, SRT, VTT, SBV, TXT |
| 47 | Convertico | 10 formats in the browser |
| 48 | Cloudinary subtitle converter | Format conversion |
| 49 | BibiGPT | Timing shifter, subtitle downloader tests |
| 50 | AllSubConverter | Batch subtitle conversion |
| 51 | HandBrake | Burn-in when encoding |
| 52 | Ezgif | Add subtitles to video |
| 53 | Clideo | Add subtitles to video |
| 54 | Bannerbear | Burn-in guide |
| 55 | Witness | Subtitle guide |
| 56 | MiniWebtool | Subtitle utilities |
| 57 | Apify | Subtitle extraction |
| 58 | Sozai | Subtitle tools |

### Subtitle translation

| # | Site | Notes |
| --- | --- | --- |
| 59 | DeepL | SRT translation keeping times, glossaries |
| 60 | Immersive Translate | Bilingual subtitles on video sites |
| 61 | subtitle-translator (rockbenben) | Many target languages at once |
| 62 | SrTranslator | SRT translation |

### Transcript and subtitle downloaders

| # | Site | Notes |
| --- | --- | --- |
| 63 | DownSub | YouTube subtitles as SRT and TXT |
| 64 | SaveSubs | Subtitle download |
| 65 | YouSubtitles | Subtitle download |
| 66 | NoteGPT | Transcript and summary |
| 67 | yt-dlp | Subtitle download from the command line |
| 68 | 4K Video Downloader | Subtitles with video |
| 69 | VideoProc | Subtitle extraction |
| 70 | Mapify | Subtitle extractor |
| 71 | Software Testing Help | Downloader list |
| 72 | The Windows Club | Subtitle download guide |
| 73 | ScrapeCreators | Transcript downloader review |

### Learning languages with dual subtitles

| # | Site | Notes |
| --- | --- | --- |
| 74 | Language Reactor | Two subtitle lines, auto-pause, word popups, saved words, export |
| 75 | Trancy | Dual subtitles, loop, AI explanations |
| 76 | Lingopie | Clickable subtitles, flashcards |
| 77 | FluentU | Interactive captions, quizzes, dictation |
| 78 | Lalea | Dual subtitles |
| 79 | SecondSub | Second subtitle line |
| 80 | FluentAI | Video learning |
| 81 | Funlingo | Dual subtitles |
| 82 | EasySubs | Dual subtitles |
| 83 | Linglass | Subtitle learning |
| 84 | DoubleSubs | Two subtitle tracks |
| 85 | Streal | Subtitle learning |
| 86 | Ukiji | Dual subtitles |
| 87 | Subtiltée | Subtitle learning |
| 88 | YouGlish | Hear a word in many videos (the model for this site's word search) |
| 89 | Yabla | Video lessons, Scribe dictation game, slow playback |

### Japanese immersion, reading and sentence mining

| # | Site | Notes |
| --- | --- | --- |
| 90 | Animelon | Anime with Japanese and English subtitles |
| 91 | Migaku | Word lookups, cards from video |
| 92 | Jiten | Word lists by difficulty, cards with screenshot and audio |
| 93 | asbplayer | Subtitle player, sentence mining to Anki |
| 94 | mpvacious | mpv add-on for Anki cards |
| 95 | subs2srs | Anki decks from subtitles, audio and snapshots |
| 96 | yt2srs | Anki cards from YouTube subtitles |
| 97 | Animebook Anki Export | Anki export for a subtitle player |
| 98 | VocabSieve | Word lookup and mining |
| 99 | Kamite | Japanese immersion desktop tool |
| 100 | Yomitan | Pop-up dictionary |
| 101 | Anki and AnkiConnect | Flashcards; import with tab-separated text |
| 102 | JPDB Immersion Kit Examples | Example sentences in JPDB |
| 103 | Immersion Kit | 400,000 sentences from anime with audio and screenshots |
| 104 | Massif | Japanese example sentence search |
| 105 | 用例.jp | Japanese sentence search |
| 106 | Yomikiri | Japanese reading helper |
| 107 | Kitsumi | Japanese immersion |
| 108 | Subtaitoru | Japanese subtitles for learners |
| 109 | ManabiDojo | Japanese study |
| 110 | Kioku | Japanese flashcards |
| 111 | DracoLanguage | Japanese learning |
| 112 | Immersely | Immersion tool |
| 113 | Japanese Zero to Hero | Courses |
| 114 | Tofugu learning resources database | Resource reviews |
| 115 | japanese-resources (donkuri) | Resource list |
| 116 | awesome-immersion | Immersion tool list |
| 117 | WaniKani anime sentences script | Sentences from subtitles |

### Dictation and shadowing

| # | Site | Notes |
| --- | --- | --- |
| 118 | Kage Japanese Shadowing | Record and compare |
| 119 | kotomo | Speaking practice |
| 120 | DailyDictation | Line-by-line dictation |
| 121 | 7ESL Dictation | Listen and write |
| 122 | Dictize | Dictation app |
| 123 | Agenda Web | Dictations by level |
| 124 | ManyThings | Listening practice |
| 125 | Victoria University of Wellington listening resources | Dictation and video exercises |
| 126 | Chinese Dictation (Product Hunt) | Video pauses for typing |

### Guidelines and directories

| # | Site | Notes |
| --- | --- | --- |
| 127 | Netflix Partner Help, Japanese timed text style guide | 13 characters per line, 2 lines, 4 characters per second |
| 128 | AlternativeTo | Lists of similar tools |
| 129 | topai.tools and Stork | AI tool directories |
| 130 | SourceForge and Slashdot | Subtitle software listings |

### Video translation and AI dubbing

| # | Site | Notes |
| --- | --- | --- |
| 131 | HeyGen video translate | Dubbing with the speaker's cloned voice and lip sync |
| 132 | Rask AI | Translation, dubbing, glossary, editing of the translated script |
| 133 | ElevenLabs Dubbing Studio | Dubbing with voice cloning, editable transcript per speaker |
| 134 | Speechify dubbing | AI voice-over in many languages |
| 135 | Synthesia | AI avatar videos, video translation |
| 136 | Vozo | Translation, dubbing, lip sync, subtitle burn-in |
| 137 | Dubverse | AI dubbing, many voices per language |
| 138 | Wavel AI | Subtitles, dubbing and voice-over |
| 139 | Papercup | Dubbing for media companies with human checks |
| 140 | Deepdub | Dubbing for film and TV |
| 141 | CAMB.AI | Dubbing and live translation of sports and events |
| 142 | Dubformer | AI dubbing for media |
| 143 | Dubly.AI | Translation with voice cloning |
| 144 | Perso AI | Dubbing and lip sync, script editor |
| 145 | Luboo | Video translation and dubbing |
| 146 | ScreenApp video translator | Upload, transcribe, translate |
| 147 | Media.io video translator | Subtitles and dubbing, exports per language |
| 148 | Murf AI dubbing | Voice-over and dubbing |
| 149 | Vidnoz video translator | Free tier, dubbing |
| 150 | Typito | Subtitles and translation in an editor |
| 151 | MiniTool MovieMaker / video translator | Desktop editor with subtitles |
| 152 | Wondershare Virbo | Video translation and avatars |
| 153 | Wondershare Filmora AI translation | Subtitles and voice translation in the editor |
| 154 | Colossyan | Avatar videos, translation |
| 155 | Winxvideo AI | Desktop video tools with subtitles |
| 156 | Pollo AI video translator | Online dubbing |
| 157 | Geekflare video translator | Online subtitles and dubbing |
| 158 | Kapwing translate | Subtitles in many languages, dubbing, burn-in |
| 159 | VEED translate | Subtitles in many languages, dubbing |
| 160 | Descript | Edit video by editing text, translation, AI voices |
| 161 | Maestra | Subtitles, translation, voice-over |
| 162 | Happy Scribe translation | Subtitle translation with glossary |
| 163 | Sonix | Transcription and translation |
| 164 | Rev | Transcripts, captions and foreign subtitles |
| 165 | Trint | Transcription and translation |
| 166 | Notta | Transcription and translation |
| 167 | Riverside | Recording, transcripts, captions |
| 168 | CapCut | Auto captions, translation, styles |
| 169 | Microsoft Clipchamp | Auto captions in an editor |
| 170 | Canva video | Captions and translation in an editor |
| 171 | InVideo | AI video, captions, translation |
| 172 | Flixier | Online editor, subtitles and translation |
| 173 | Submagic | Styled captions for short videos |
| 174 | Captions (captions.ai) | AI captions, dubbing, lip sync |
| 175 | Simplified | Subtitles and translation |
| 176 | Animaker | Subtitles, translation, voice-over |
| 177 | Smartcat | Subtitle translation with glossaries and editors |
| 178 | Matesub | Subtitle editor with machine translation |
| 179 | Subly | Subtitles and translation for teams |
| 180 | Amara | Volunteer and paid subtitle translation |
| 181 | YouTube auto-dubbing and auto-translated captions | Translated audio tracks and captions on YouTube |
| 182 | Microsoft Azure AI video translation | Cloud video translation with AI voices |
| 183 | Google Cloud Speech-to-Text, Translation and Text-to-Speech | Cloud building blocks for dubbing |
| 184 | Amazon Transcribe, Translate and Polly | Cloud building blocks for dubbing |
| 185 | Brightcove | Video platform with captions and translation |

### Live translation of talks and streams

| # | Site | Notes |
| --- | --- | --- |
| 186 | Wordly | Live captions and translation for meetings |
| 187 | Interprefy | Live interpretation and AI captions |
| 188 | StreamTranslate | Live stream translation |
| 189 | Maestra Live | Live captions and translation |
| 190 | Microsoft Teams live translated captions | Captions in the language you choose |
| 191 | Google Meet translated captions | Captions translated live |
| 192 | Zoom translated captions | Captions translated live |
| 193 | Chrome Live Caption and Live Translate | Captions for any sound playing in Chrome |
| 194 | Android Live Caption | Captions for any sound on the phone |
| 195 | Apple Live Captions | Captions for any sound on iPhone and Mac |

### Browser extensions that translate videos

| # | Site | Notes |
| --- | --- | --- |
| 196 | VoxSub | Reads translated subtitles aloud as a voice-over |
| 197 | InterSub | Two subtitle languages on streaming sites |
| 198 | Dualsub | Two subtitle languages on YouTube |
| 199 | Twinread | Dual subtitles for learners |
| 200 | Immersive Translate | Page and video subtitle translation |
| 201 | eJOY English | Dual subtitles and word saving |
| 202 | Mate Translate | Translates selected text and subtitles |
| 203 | YouTube Dual Subtitles | Second subtitle line on YouTube |
| 204 | Subtitles for Language Learning (Netflix) | Two subtitle languages |
| 205 | Glarity, Monica, Sider, Merlin | AI summaries and transcripts of videos |
| 206 | Eightify and NoteGPT | Video summaries from transcripts |

### Open-source projects for video translation

| # | Project | Notes |
| --- | --- | --- |
| 207 | VideoLingo | Netflix-style splitting, terminology and context-aware translation, dubbing (Apache 2.0) |
| 208 | pyVideoTrans | Recognition, translation and dubbing on a computer (GPL 3.0) |
| 209 | KrillinAI | Translation and dubbing with large language models |
| 210 | SoniTranslate | Dubbing with open speech models |
| 211 | Linly-Dubbing | Dubbing and lip sync |
| 212 | open-dubbing | Dubbing with open models |
| 213 | YouDub | Translates and dubs YouTube videos |
| 214 | ViDubb | Dubbing with voice cloning |
| 215 | Subtitle Edit | Subtitle editor with translation and checks (GPL 3.0) |
| 216 | Aegisub | Subtitle timing and ASS styling (BSD) |
| 217 | Subtitle Composer | Subtitle editor |
| 218 | auto-subtitle and subsai | Whisper subtitles from the command line |
| 219 | Buzz | Whisper transcription on a computer (MIT) |
| 220 | whisper.cpp | Whisper in C/C++, also in the browser with WebAssembly (MIT) |
| 221 | faster-whisper, WhisperX, stable-ts | Faster Whisper with better word timing |

### Open models

| # | Model | Notes |
| --- | --- | --- |
| 222 | Whisper (OpenAI) | Speech recognition in many languages (MIT) |
| 223 | Kotoba-Whisper | Whisper trained on Japanese speech (ReazonSpeech), Apache 2.0 |
| 224 | ReazonSpeech | Japanese speech corpus and models, also in sherpa-onnx |
| 225 | whisper-large-v3-turbo (ONNX) | Faster large Whisper |
| 226 | SenseVoice | Fast recognition for Chinese, Japanese, Korean, English |
| 227 | Moonshine | Small speech recognition models for devices |
| 228 | OPUS-MT (Helsinki-NLP) | Small translation models per language pair (CC BY 4.0) |
| 229 | NLLB-200 (Meta) | Translation between 200 languages (CC BY-NC 4.0) |
| 230 | M2M-100 and MADLAD-400 | Many-language translation models |
| 231 | SeamlessM4T (Meta) | Speech and text translation |
| 232 | Piper and vits-web | Fast text-to-speech voices that run in the browser (MIT) |
| 233 | Kokoro and Kokoro.js | Small text-to-speech model, Apache 2.0 |
| 234 | Coqui XTTS | Voice cloning text-to-speech |
| 235 | OpenVoice | Voice cloning |
| 236 | CosyVoice | Multilingual text-to-speech |
| 237 | GPT-SoVITS | Voice cloning, strong for Japanese |
| 238 | F5-TTS | Voice cloning text-to-speech |
| 239 | kuromoji.js | Japanese word splitting and readings (Apache 2.0) |
| 240 | Transformers.js and ONNX Runtime Web | Run these models in a browser (Apache 2.0, MIT) |

## Open models and code used by the page

All of these run in the visitor's browser. None of them needs a server, an account or Claude.

| Used for | Model or code | Licence |
| --- | --- | --- |
| Japanese speech recognition | Whisper base and small, Kotoba-Whisper, through Transformers.js and ONNX Runtime Web | MIT, Apache 2.0 |
| Translation on the device | OPUS-MT (English), NLLB-200 (other languages) | CC BY 4.0, CC BY-NC 4.0 |
| Translation in Chrome | Chrome's built-in Translator API | Part of the browser |
| Live captions | The browser's Web Speech API | Part of the browser |
| Voice-over | The browser's speech synthesis voices | Part of the browser and the system |
| Furigana, dictation scoring, word list | kuromoji.js with the IPA dictionary, WanaKana, the site's own dictionary | Apache 2.0, MIT |
| Video with captions | The browser's canvas and MediaRecorder | Part of the browser |

Looked at but not added yet: Piper voices (no Japanese voice, and about 60 MB per voice) and Kokoro.js
(its browser version reads English only) for a voice-over that sounds the same on every device;
ReazonSpeech through sherpa-onnx's WebAssembly build as another Japanese recogniser; and cloned voices and
lip sync, which need a GPU server.
