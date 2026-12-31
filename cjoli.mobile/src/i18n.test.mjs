import assert from "node:assert/strict";
import { test } from "node:test";
import { setLanguage, t, toLanguage, translate } from "./i18n.ts";
import fr from "./locales/fr.ts";

const LANGUAGES = ["cs", "de", "en", "es", "fi", "fr", "nl", "pt"];

test("the language of the phone, or English", () => {
  assert.equal(toLanguage("pt-BR"), "pt");
  assert.equal(toLanguage("cs"), "cs");
  // Filipino is not Finnish
  assert.equal(toLanguage("fil-PH"), "en");
});

test("the language chosen in the app", () => {
  setLanguage("nl");
  assert.equal(t("language"), "Taal");
  setLanguage("fr");
  assert.equal(t("language"), "Langue");
});

test("the plural of each language", () => {
  const get = (language, ...counts) =>
    counts.map((count) => translate(language, "point", { count }));
  assert.deepEqual(get("fr", 0, 1, 2), ["0 point", "1 point", "2 points"]);
  assert.deepEqual(get("en", 0, 1, 2), ["0 points", "1 point", "2 points"]);
  assert.deepEqual(get("cs", 0, 1, 4, 5), [
    "0 bodů",
    "1 bod",
    "4 body",
    "5 bodů",
  ]);
});

test("each translation has the values and the forms of its language", async () => {
  const getNames = (text) => [...new Set(text.match(/\{\w+\}/g))].sort().join();
  for (const language of LANGUAGES) {
    const { default: texts } = await import(`./locales/${language}.ts`);
    for (const [key, text] of Object.entries(texts)) {
      const forms = text.split("|");
      assert.ok(text, `${language} ${key}`);
      assert.equal(getNames(text), getNames(fr[key]), `${language} ${key}`);
      assert.ok(
        [1, language == "cs" ? 3 : 2].includes(forms.length),
        `${language} ${key}`,
      );
    }
  }
});
