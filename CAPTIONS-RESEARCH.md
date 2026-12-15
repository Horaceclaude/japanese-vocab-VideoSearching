# What the captions page learned from other sites

The starting point was HappyScribe's Japanese to English subtitle generator
(https://www.happyscribe.com/subtitle-generator/japanese-to-english-subtitles). Around it, 130 related
sites and tools were looked at: subtitle generators and editors, subtitle converters, transcript
downloaders, dual-subtitle language apps, Japanese immersion and sentence-mining tools, dictation and
shadowing trainers, and published subtitle style guides. The research was done with web searches in
December 2026; features are as the sites describe them.

Everything adopted runs in the browser, so the page still works as a plain static site with no server.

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

Already on the page before this work: Japanese speech recognition in the browser, live captions,
translation into many languages at once, furigana, full screen with both languages, the transcript list,
subtitle file import, pasted YouTube transcripts, and links to the word search.

Not adopted: human proofreading (HappyScribe's paid 99% service), AI dubbing and lip sync (HeyGen, Rask,
ElevenLabs), avatar videos, team workspaces, and anything that needs a server or an account.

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
