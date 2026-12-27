# Teacher review required: 44:14:5 root entry

**Status: draft; qualified teacher and localized language review pending. Do not merge or publish until approved.** This is a lexical morphology correction, not a new interpretation of the verse.

Primary linguistic sources:

- [Quranic Arabic Corpus – 44:14:5 morphology](https://corpus.quran.com/wordmorphology.jsp?location=%2844%3A14%3A5%29)
- [Quranic Arabic Corpus – root ع ل م](https://corpus.quran.com/qurandictionary.jsp?root=Elm)
- [Verse in context](https://quran.com/44/14)

The word in the verse is مُعَلَّمٌ (lemma مُعَلَّم, muʿallam), a Form II passive participle (pattern مُفَعَّل): one taught. It is not مُعَلِّم (muʿallim), the active participle “teacher”. The corpus lists one occurrence of the passive participle. The display uses the uninflected lemma; the reference and count remain 44:14 and 1. Generic active-participle examples unrelated to an attested verse remain valid and are unchanged.

Proposed localized lexical glosses (review each before release):

| Locale | Gloss | Part of speech |
|---|---|---|
| en | one taught | passive participle |
| ar | من تلقّى التعليم | اسم مفعول |
| fr | personne instruite | participe passif |
| ms | orang yang diajar | partisipel pasif |
| tr | kendisine öğretilen kişi | edilgen ortaç (ism-i mef'ul) |
| ur | وہ شخص جسے سکھایا گیا | اسمِ مفعول |
| ru | тот, кого обучили | страдательное причастие |

Please confirm lemma, diacritics, count/reference, transliteration, morphology, translations and the distinction between the lexical gloss and the accusation in the verse. The previous standalone bundle example about a teacher in a classroom has been removed from this attested entry, not presented as a Qur'anic example. Standalone pattern ID is null, because the available p:mufal catalog entry is Form IV, not Form II. Other valid generic active participle examples remain.

## Separate Android follow-up (read-only audit; not changed here)

- QARI public/tarakeeb/index.html: r:علم:6 carries the inaccurate active participle and 44:14 reference.
- QARI data/tarakeebRootGrounding.json: the same active-participle teacher entry is present; it can reach AI tutor grounding.
- QARI data/tarakeebQuestions.json: r:علم:6 is referenced as a distractor; review question validity after correction.
- QARI data/tarakeebAyahRoots.json: 44:14 root association itself is correct; no change implied.
- QARI scripts/tarakeeb/build-root-pages.mjs exports source material for the website. Coordinate the canonical app update before the next website regeneration, or it may restore the error.

The standalone website retains stable r:علم:6 to avoid breaking indexed references. Previously saved mastery for this entry may reflect the old definition; consider a targeted review prompt in future app work. No Android app, API, feature flags, production site, or social content are changed in this draft.
