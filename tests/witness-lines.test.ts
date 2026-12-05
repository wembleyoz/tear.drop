import assert from "node:assert/strict";
import { test } from "node:test";
import { asLines } from "../lib/witness-lines";

test("short thoughts become lines without empty lines between them", () => {
  assert.equal(asLines("Od dzieciństwa.\n\nCo w tym jest dziś najcięższe?"), "Od dzieciństwa.\nCo w tym jest dziś najcięższe?");
  assert.equal(asLines("Jeden.\n \n\nDwa.\n\nTrzy?\n"), "Jeden.\nDwa.\nTrzy?");
});

test("a single line and lines already together stay as they are", () => {
  assert.equal(asLines("Grasz sam w nocy."), "Grasz sam w nocy.");
  assert.equal(asLines("Tak?\nJak teraz?"), "Tak?\nJak teraz?");
});

test("a longer answer keeps its paragraphs", () => {
  const long = "Teardrop to kontemplacyjna talia 74 kart. ".repeat(4).trim();
  assert.equal(asLines(`${long}\n\nCzy chcesz kartę?`), `${long}\n\nCzy chcesz kartę?`);
});

test("each sentence of a short answer gets its own line", () => {
  assert.equal(
    asLines("Tak trudno, gdy tata pyta, kim jesteś. Za czym w nim najbardziej tęsknisz?"),
    "Tak trudno, gdy tata pyta, kim jesteś.\nZa czym w nim najbardziej tęsknisz?",
  );
  assert.equal(asLines("Dwadzieścia lat czekania… Co teraz widzisz?"), "Dwadzieścia lat czekania…\nCo teraz widzisz?");
  assert.equal(asLines("Ciepło. Nikt tak już nie mówi."), "Ciepło.\nNikt tak już nie mówi.");
  assert.equal(asLines("Jestem tu.\n\nNie musisz się spieszyć. Co teraz?"), "Jestem tu.\nNie musisz się spieszyć.\nCo teraz?");
});

test("a pause sentence that trails off stays whole", () => {
  assert.equal(asLines("Nigdy jej nie wybaczyłaś…"), "Nigdy jej nie wybaczyłaś…");
  assert.equal(asLines("Jej ręce, które pachniały chlebem..."), "Jej ręce, które pachniały chlebem...");
});

test("no break inside quotes, brackets, emphasis, abbreviations or before a small letter", () => {
  assert.equal(asLines("Karta mówi: „Widzę. Nie muszę działać.” Co w tym słyszysz?"), "Karta mówi: „Widzę. Nie muszę działać.”\nCo w tym słyszysz?");
  assert.equal(asLines("Maria płacze przy grobie (J 20,11. Tak). Co widzisz?"), "Maria płacze przy grobie (J 20,11. Tak).\nCo widzisz?");
  assert.equal(asLines("To jest **twoje. Twoje** zdanie."), "To jest **twoje. Twoje** zdanie.");
  assert.equal(asLines("Na przykład np. Marta. Co dalej?"), "Na przykład np. Marta.\nCo dalej?");
  assert.equal(asLines("Wiem... może. Co dalej?"), "Wiem... może.\nCo dalej?");
});

test("long, many-sentence and list answers keep their shape", () => {
  const many = "Jeden. Dwa. Trzy. Cztery. Pięć?";
  assert.equal(asLines(many), many);
  const crisis = "Dobrze, że to piszesz. Czy coś ci teraz grozi?\n\n- 116 123 (Kryzysowy Telefon Zaufania)\n- 112 (gdy życie jest zagrożone teraz)";
  assert.equal(asLines(crisis), crisis);
  const long = "Teardrop to talia kart i rozmowa, która pomaga zrozumieć siebie, czerpiąc z Ewangelii i liter. ".repeat(3).trim() + " Czy chcesz kartę?";
  assert.equal(asLines(long), long);
});
