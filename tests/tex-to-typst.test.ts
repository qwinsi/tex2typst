import { describe, it, test, expect } from 'vitest';
import { tokenize_tex } from '../src/tex-tokenizer';
import { parseTex } from '../src/tex-parser';
import { tex2typst } from '../src/index';
import { TypstWriterError } from '../src/typst-writer';
import { TexNode, TexToken } from '../src/tex-types';
import type { Tex2TypstOptions } from '../src/exposed-types';
import { loadTestCases, TestCase } from './test-common';
import { ConverterError } from '../src/convert';

describe('options', () => {
    it('nonStrict = false', function () {
        const input = '\\nonExistentCommand';
        // must throw error
        expect(() => tex2typst(input, { nonStrict: false })).toThrowError(ConverterError);
    });


    it('fracToSlash = true', function () {
        const input = '\\frac{a}{b}';
        const expected = 'a/b';
        const res = tex2typst(input, { fracToSlash: true });
        expect(res).toEqual(expected);
    });

    it('fracToSlash = false', function () {
        const input = '\\frac{a}{b}';
        const expected = 'frac(a, b)';
        const res = tex2typst(input, { fracToSlash: false });
        expect(res).toEqual(expected);
    });


    it('non-ASCII text', function () {
        const input = 'a + b = \\text{こにちは、世界}';
        const expected = 'a + b = "こにちは、世界"';
        const res = tex2typst(input);
        expect(res).toEqual(expected);
    });

    it('preferShorthands = true', function () {
        const map = new Map<string, string>([
            ['a \\rightarrow b', 'a -> b'],
            ['a \\to b', 'a -> b'],
            ['a \\implies b', 'a ==> b'],
            ['a \\iff b', 'a <==> b'],
            ['a \\ll b', 'a << b'],
            ['a \\gg b', 'a >> b'],

        ]);
        for(const [input, expected] of map.entries()) {
            const res = tex2typst(input, { preferShorthands: true });
            expect(res).toEqual(expected);
        }
    });

    it('preferShorthands = false', function () {
        const map = new Map<string, string>([
            ['a \\rightarrow b', 'a arrow.r b'],
            ['a \\to b', 'a arrow.r b'],
            ['a \\implies b', 'a arrow.r.double.long b'],
            ['a \\iff b', 'a arrow.l.r.double.long b'],
            ['a \\ll b', 'a lt.double b'],
            ['a \\gg b', 'a gt.double b'],

        ]);
        for(const [input, expected] of map.entries()) {
            const res = tex2typst(input, { preferShorthands: false });
            expect(res).toEqual(expected);
        }
    });

    it ('customTexMacros', function () {
        const input = '\\myop y=\\sgn(x)';
        const expected = 'op("myop") y = op("sgn")(x)';
        const res = tex2typst(input, { customTexMacros: {
            '\\myop': '\\operatorname{myop}',
            '\\sgn': '\\operatorname{sgn}',
        } });
        expect(res).toEqual(expected);
    });

    it ('customTexMacros 2', function () {
        const input = '123 \\foo 456';
        const expected = '123 root(3, x) 456';
        const res = tex2typst(input, { customTexMacros: {
            '\\foo': '\\sqrt[3]{x}',
        } });
        expect(res).toEqual(expected);
    });

    test('necessary spacing after arrow', function() {
        const input = '\\rightarrow()';
        const expected = 'arrow.r ()'; // 'arrow.r()' fails to compile in Typst
        const res = tex2typst(input, { preferShorthands: false });
        expect(res).toEqual(expected);
    });

    test('\\limits and \\nolimits attach to preceding operator', function () {
        expect(tex2typst('\\sum\\limits_{i=1}^{n} i')).toEqual('limits(sum)_(i = 1)^n i');
        expect(tex2typst('\\sum \\limits_{i=1}^{n} i')).toEqual('limits(sum)_(i = 1)^n i');
        expect(tex2typst('\\int\\limits_0^1 x')).toEqual('limits(integral)_0^1 x');
        expect(tex2typst('\\lim\\limits_{x \\to 0} f(x)')).toEqual('limits(lim)_(x -> 0) f(x)');
        expect(tex2typst('\\sum\\nolimits_{i=1}^{n} i')).toEqual('scripts(sum)_(i = 1)^n i');
        expect(tex2typst('\\displaystyle \\sum\\limits_{i=1}^{n} i')).toEqual('display(limits(sum)_(i = 1)^n i)');
    });

    test('grouped scripted base preserves grouping', function () {
        expect(tex2typst('{a^b}^c')).toEqual('(a^b)^c');
        expect(tex2typst('{a_b}_c')).toEqual('(a_b)_c');
        expect(tex2typst('{a^b}_c')).toEqual('(a^b)_c');
        expect(tex2typst('{{a^b}^c}^d')).toEqual('((a^b)^c)^d');
    });
});


const caseFiles = ["struct-tex2typst.yaml", "symbol.yml", "struct-bidirection.yaml", "integration-tex2typst.yaml"];

caseFiles.forEach((ymlFilename) => {
  const suite = loadTestCases(ymlFilename);
  describe(ymlFilename, () => {
    suite.cases.forEach((c: TestCase) => {
      test(c.title, function() {
        const {tex, typst} = c;
        let tokens: null | TexToken[] = null;
        let tex_node: null | TexNode = null;
        let result: null | string = null;
        try {
          const settings: Partial<Tex2TypstOptions> = {
            nonStrict: c.nonStrict? c.nonStrict: false,
            preferShorthands: c.preferShorthands !== undefined? c.preferShorthands: true,
            inftyToOo: c.inftyToOo !== undefined? c.inftyToOo: false,
            customTexMacros: c.customTexMacros? c.customTexMacros: {},
          };
          tokens = tokenize_tex(tex);
          tex_node = parseTex(tex, settings.customTexMacros!);
          result = tex2typst(tex, settings);
          if (result !== typst) {
            console.log(`====== 😭 Wrong ======`);
            console.log(tex);
            console.log(tokens);
            console.dir(tex_node, {depth: null});
          }
          expect(result).toBe(typst);
        } catch (e) {
          console.log(`====== 😭 Error ======`);
          if (e instanceof TypstWriterError) {
            console.log(e.node);
          }
          if (tex_node !== null) {
            console.dir(tex_node, {depth: null});
          }
          console.log(tex);
          throw e;
        }
      })
    });
  });
});
