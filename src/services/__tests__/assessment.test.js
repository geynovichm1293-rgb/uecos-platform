import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateScore, determineStartingLevel } from '../assessment.js';

test('determineStartingLevel maps score bands correctly', () => {
  assert.equal(determineStartingLevel(85), 'LIKELY_MASTERED');
  assert.equal(determineStartingLevel(65), 'PRACTICING');
  assert.equal(determineStartingLevel(45), 'DEVELOPING');
  assert.equal(determineStartingLevel(25), 'INTRODUCED');
  assert.equal(determineStartingLevel(5), 'NOT_ASSESSED');
});

test('assessment scoring uses server answer keys, not client correctness flags', () => {
  const questions = [
    { id: 1, correctAnswer: 'Paris' },
    { id: 2, correctAnswer: '4' },
    { id: 3, correctAnswer: 'Blue' },
    { id: 4, correctAnswer: 'Earth' }
  ];
  const responses = [
    { questionId: 1, answer: ' paris ', isCorrect: false },
    { questionId: 2, answer: '4', isCorrect: false },
    { questionId: 3, answer: 'red', isCorrect: true },
    { questionId: 4, answer: 'earth', isCorrect: false }
  ];
  assert.equal(calculateScore(questions, responses), 75);
});

test('assessment scoring rejects duplicate or missing answers', () => {
  const questions = [{ id: 1, correctAnswer: 'yes' }, { id: 2, correctAnswer: 'no' }];
  assert.throws(() => calculateScore(questions, [
    { questionId: 1, answer: 'yes' },
    { questionId: 1, answer: 'no' }
  ]), /every assessment question|answer key/i);
});

test('assessment scoring refuses questions without server-side answer keys', () => {
  assert.throws(() => calculateScore([{ id: 1, text: 'placeholder' }], [
    { questionId: 1, answer: 'anything', isCorrect: true }
  ]), /answer key/i);
});
