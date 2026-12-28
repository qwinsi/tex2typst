
import { describe, test, expect } from 'vitest';
import { loadTestCases, TestCase  } from './test-common';
import { Typst2TexOptions } from '../src/exposed-types';
import { typst2tex } from '../src';

const options: Typst2TexOptions = {
    blockMathMode: true,
};

describe('examples', () => {
    test('a + b', function () {
        const res = typst2tex('a + b', options);
        expect(res).toEqual('a + b');
    });

    test('sqrt(x)', function () {
        const res = typst2tex('sqrt(x)', options);
        expect(res).toEqual('\\sqrt{x}');
    });

    test('integral_a^b f(x) dif x', function () {
        const res = typst2tex('integral_a^b f(x) dif x', options);
        expect(res).toEqual('\\int_a^b f(x) \\mathrm{d} x');
    });

    test('lr({a + 1/3))', function () {
        const res = typst2tex('lr({a + 1/3))', options);
        expect(res).toEqual('\\left\\{a + \\frac{1}{3} \\right)');
    });

    test('blockMathMode = false', function () {
        const typst_code_1 = "a = display(sum_i x_i) b";
        const res1 = typst2tex(typst_code_1, { blockMathMode: false });
        expect(res1).toEqual(String.raw`a = \displaystyle \sum_i x_i \textstyle b`);

        const typst_code_2 = "a = inline(sum_i x_i) b";
        const res2 = typst2tex(typst_code_2, { blockMathMode: false });
        expect(res2).toEqual(String.raw`a = \textstyle \sum_i x_i b`);
    });

    test('blockMathMode = true', function () {
        const typst_code_1 = "a = inline(sum_i x_i) b";
        const res1 = typst2tex(typst_code_1, { blockMathMode: true });
        expect(res1).toEqual(String.raw`a = \textstyle \sum_i x_i \displaystyle b`);

        const typst_code_2 = "a = display(sum_i x_i) b";
        const res2 = typst2tex(typst_code_2, { blockMathMode: true });
        expect(res2).toEqual(String.raw`a = \displaystyle \sum_i x_i b`);
    });

    test('half-open intervals and unmatched left parenthesis', function () {
        expect(typst2tex('(a,b]', options)).toEqual('(a, b]');
        expect(typst2tex('[a,b)', options)).toEqual('[a, b)');
        expect(typst2tex('(a, b] union (c, d)', options)).toEqual('(a, b] \\cup (c, d)');
        expect(typst2tex('[a, b) union (c, d]', options)).toEqual('[a, b) \\cup (c, d]');
        expect(typst2tex('(lr([1/3))) / 2', options)).toEqual('\\frac{\\left[\\frac{1}{3} \\right)}{2}');
        expect(typst2tex('(lr((a, b])) / 2', options)).toEqual('\\frac{(a, b]}{2}');
    });

    test('chained right-associative scripts', function () {
        expect(typst2tex('a^b^c', options)).toEqual('a^{b^c}');
        expect(typst2tex('a_b_c', options)).toEqual('a_{b_c}');
        expect(typst2tex('a^b^c^d', options)).toEqual('a^{b^{c^d}}');
        expect(typst2tex('a^b_c', options)).toEqual('a_c^b');
        expect(typst2tex('a_b^c', options)).toEqual('a_b^c');
        expect(typst2tex('a^(b + 1)^c', options)).toEqual('a^{(b + 1)^c}');
        expect(typst2tex('a^(b^c)^d', options)).toEqual('a^{(b^c)^d}');
        expect(typst2tex('a_(b_c)_d', options)).toEqual('a_{(b_c)_d}');
        expect(typst2tex('a^(b_c)^d', options)).toEqual('a^{(b_c)^d}');
        expect(typst2tex('a^(1/2)^c', options)).toEqual('a^{\\left(\\frac{1}{2} \\right)^c}');
    });

    test('escaped slash round-trips as literal slash', function () {
        expect(typst2tex('a \\/ b', options)).toEqual('a / b');
        expect(typst2tex('(a + b) \\/ c', options)).toEqual('(a + b) / c');
    });
});

describe('shorthands', () => {
    test('<->', function () {
        expect(typst2tex('<->')).toEqual('\\leftrightarrow');
    });
});


describe('struct-typst2tex.yaml', function () {
    const suite = loadTestCases('struct-typst2tex.yaml');
    suite.cases.forEach((c: TestCase) => {
        test(c.title, function () {
            const res = typst2tex(c.typst, options);
            expect(res).toEqual(c.tex);
        });
    });
});

describe('struct-bidirection.yaml', function () {
    const suite = loadTestCases('struct-bidirection.yaml');
    suite.cases.forEach((c: TestCase) => {
        test(c.title, function () {
            const res = typst2tex(c.typst, options);
            expect(res).toEqual(c.tex);
        });
    });
});