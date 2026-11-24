/**
 * M2 Universal Microsoft Office & Excel Knowledge Engine
 * Comprehensive reference covering:
 *   1. Microsoft Excel (All formula categories, 95+ essential & modern dynamic-array formulas,
 *      PivotTables, Power Query, DAX/Power Pivot, Data Validation, Conditional Formatting, VBA & Error Diagnostics)
 *   2. Microsoft Word (Styles, TOC, Section & Page Breaks, Headers/Footers, Mail Merge, Track Changes, Citations)
 *   3. Microsoft PowerPoint (Slide Master, Layouts, Morph & Transitions, Animation Pane, Presenter View, Export)
 *   4. Microsoft Outlook, Access, OneNote, Publisher & Microsoft 365 Collaboration
 */

import type { KnowledgeProvenance } from './types.js';

export type OfficeAppId = 'excel' | 'word' | 'powerpoint' | 'outlook' | 'access' | 'onenote' | 'm365';

export type ExcelFormulaCategory =
  | 'Lookup & Reference'
  | 'Logical & Error Handling'
  | 'Math, Aggregation & Conditional'
  | 'Dynamic Arrays & Lambda'
  | 'Text & String Manipulation'
  | 'Date & Time'
  | 'Financial & Accounting'
  | 'Statistical & Database';

export interface ExcelFormulaEntry {
  name: string;
  category: ExcelFormulaCategory;
  syntax: string;
  purposeEn: string;
  purposeHa: string;
  example: string;
  notes?: string;
}

export interface OfficeAppGuide {
  id: string;
  appId: OfficeAppId;
  title: string;
  hausaTitle: string;
  summary: string;
  coreModules: Array<{ topic: string; details: string; hausaNote: string }>;
  essentialShortcuts: Array<{ shortcut: string; action: string }>;
  commonPitfallsAndFixes: Array<{ issue: string; solution: string }>;
  provenance: KnowledgeProvenance;
}

const OFFICE_PROVENANCE = (topic: string): KnowledgeProvenance => ({
  source: `Microsoft 365 & Office Reference Standard (${topic})`,
  authorOrPublisher: 'M2 Universal Office & Productivity Academy',
  date: '2026-01-01',
  language: 'en / ha',
  license: 'Educational Reference & Productivity Curriculum',
  verificationStatus: 'VERIFIED_STANDARD',
  version: '1.0.0',
  originalReference: topic,
});

export const EXCEL_FORMULAS_CATALOG: readonly ExcelFormulaEntry[] = [
  // 1. Lookup & Reference
  {
    name: 'XLOOKUP',
    category: 'Lookup & Reference',
    syntax: '=XLOOKUP(lookup_value, lookup_array, return_array, [if_not_found], [match_mode], [search_mode])',
    purposeEn: 'Modern replacement for VLOOKUP/HLOOKUP that searches in any direction (left, right, up, down) with built-in not-found handling.',
    purposeHa: 'Sabuwar ƙa’idar bincike da ke maye gurbin VLOOKUP; tana bincike ta kowane gefe (hagu ko dama) kuma tana ba da saƙon kuskure idan ba a samu ba.',
    example: '=XLOOKUP(A2, D2:D100, F2:F100, "Not Found")',
    notes: 'Requires Excel 365 / Excel 2021+. Use INDEX/MATCH for older Excel versions.',
  },
  {
    name: 'XMATCH',
    category: 'Lookup & Reference',
    syntax: '=XMATCH(lookup_value, lookup_array, [match_mode], [search_mode])',
    purposeEn: 'Returns the relative position of an item in an array or range, defaulting to exact match.',
    purposeHa: 'Tana gano lambar matsayin abu a cikin jerin sel (range).',
    example: '=XMATCH("Kano", A2:A50)',
  },
  {
    name: 'VLOOKUP',
    category: 'Lookup & Reference',
    syntax: '=VLOOKUP(lookup_value, table_array, col_index_num, [range_lookup])',
    purposeEn: 'Looks up a value in the leftmost column of a table and returns a value in the same row from a specified column.',
    purposeHa: 'Tana duba wani suna ko lamba a layin farko na hagu cikin tebur, sannan ta fito da bayanin da ke layin gaba.',
    example: '=VLOOKUP(A2, $D$2:$G$100, 3, FALSE)',
    notes: 'Always pass FALSE (or 0) for exact match unless doing sorted range tiers.',
  },
  {
    name: 'HLOOKUP',
    category: 'Lookup & Reference',
    syntax: '=HLOOKUP(lookup_value, table_array, row_index_num, [range_lookup])',
    purposeEn: 'Searches horizontally across the top row of a table and returns a value from a specified row.',
    purposeHa: 'Tana bincike a kwance (row na sama) ta fito da sakamako daga ƙasan layi.',
    example: '=HLOOKUP("Q2", $A$1:$E$10, 4, FALSE)',
  },
  {
    name: 'INDEX',
    category: 'Lookup & Reference',
    syntax: '=INDEX(array, row_num, [column_num])',
    purposeEn: 'Returns the value at a given row and column intersection inside a range or array.',
    purposeHa: 'Tana ɗauko abin da ke cikin wani takamaiman row da column a cikin tebur.',
    example: '=INDEX($C$2:$C$100, MATCH(E2, $A$2:$A$100, 0))',
  },
  {
    name: 'MATCH',
    category: 'Lookup & Reference',
    syntax: '=MATCH(lookup_value, lookup_array, [match_type])',
    purposeEn: 'Finds the position number of a value in a single row or column (use 0 for exact match).',
    purposeHa: 'Tana nuna lambar wurin da wani bayani yake a cikin jeri; a yi amfani da 0 don daidaito.',
    example: '=MATCH(105, $A$2:$A$100, 0)',
  },
  {
    name: 'CHOOSE',
    category: 'Lookup & Reference',
    syntax: '=CHOOSE(index_num, value1, [value2], ...)',
    purposeEn: 'Selects one value from a list based on an index number (1..254).',
    purposeHa: 'Tana zaɓar ɗaya daga cikin zaɓuka gwargwadon lamba.',
    example: '=CHOOSE(A2, "Poor", "Fair", "Good", "Excellent")',
  },
  {
    name: 'OFFSET',
    category: 'Lookup & Reference',
    syntax: '=OFFSET(reference, rows, cols, [height], [width])',
    purposeEn: 'Returns a dynamic range shifted by a number of rows and columns from a starting cell.',
    purposeHa: 'Tana matsar da nuni (range) zuwa gaba ko ƙasa da adadin layuka.',
    example: '=SUM(OFFSET(A1, 1, 0, 5, 1))',
  },
  {
    name: 'INDIRECT',
    category: 'Lookup & Reference',
    syntax: '=INDIRECT(ref_text, [a1])',
    purposeEn: 'Converts a text string into an active cell or range reference (often used for dynamic sheet references or dependent dropdowns).',
    purposeHa: 'Tana mayar da rubutun sunan sel ko shafi zuwa nuni mai aiki.',
    example: '=SUM(INDIRECT(A1 & "!B2:B20"))',
  },
  {
    name: 'ROW',
    category: 'Lookup & Reference',
    syntax: '=ROW([reference])',
    purposeEn: 'Returns the row number of a reference.',
    purposeHa: 'Tana ba da lambar layi (row).',
    example: '=ROW(A10)',
  },
  {
    name: 'ROWS',
    category: 'Lookup & Reference',
    syntax: '=ROWS(array)',
    purposeEn: 'Counts how many rows exist in a range or array.',
    purposeHa: 'Tana ƙirga adadin layuka a cikin range.',
    example: '=ROWS(A2:A50)',
  },
  {
    name: 'COLUMN',
    category: 'Lookup & Reference',
    syntax: '=COLUMN([reference])',
    purposeEn: 'Returns the column number of a reference (A=1, B=2, ...).',
    purposeHa: 'Tana ba da lambar column.',
    example: '=COLUMN(D5)',
  },
  {
    name: 'COLUMNS',
    category: 'Lookup & Reference',
    syntax: '=COLUMNS(array)',
    purposeEn: 'Counts how many columns are in a range or array.',
    purposeHa: 'Tana ƙirga adadin columns a cikin range.',
    example: '=COLUMNS(A1:F10)',
  },
  {
    name: 'TRANSPOSE',
    category: 'Lookup & Reference',
    syntax: '=TRANSPOSE(array)',
    purposeEn: 'Flips rows into columns and columns into rows.',
    purposeHa: 'Tana juya layuka su zama columns, columns su zama rows.',
    example: '=TRANSPOSE(A1:D3)',
  },

  // 2. Dynamic Arrays & Lambda
  {
    name: 'FILTER',
    category: 'Dynamic Arrays & Lambda',
    syntax: '=FILTER(array, include, [if_empty])',
    purposeEn: 'Dynamically extracts rows or columns matching one or more logical conditions.',
    purposeHa: 'Tana tace bayanan tebur ta fitar da waɗanda suka cika sharaɗi kai tsaye.',
    example: '=FILTER(A2:D100, (C2:C100="Kano")*(D2:D100>5000), "No Match")',
  },
  {
    name: 'SORT',
    category: 'Dynamic Arrays & Lambda',
    syntax: '=SORT(array, [sort_index], [sort_order], [by_col])',
    purposeEn: 'Sorts a range or array dynamically (1 = ascending, -1 = descending).',
    purposeHa: 'Tana jera bayanai cikin tsari (daga ƙarami zuwa babba ko akasin haka).',
    example: '=SORT(A2:C50, 3, -1)',
  },
  {
    name: 'SORTBY',
    category: 'Dynamic Arrays & Lambda',
    syntax: '=SORTBY(array, by_array1, [sort_order1], ...)',
    purposeEn: 'Sorts a range based on values in one or more corresponding ranges.',
    purposeHa: 'Tana jera tebur bisa darajar wani layi daban.',
    example: '=SORTBY(A2:B50, C2:C50, -1)',
  },
  {
    name: 'UNIQUE',
    category: 'Dynamic Arrays & Lambda',
    syntax: '=UNIQUE(array, [by_col], [exactly_once])',
    purposeEn: 'Extracts distinct values from a list or range.',
    purposeHa: 'Tana cire maimaituwa ta bar sunaye ko lambobi guda-guda kawai.',
    example: '=SORT(UNIQUE(B2:B200))',
  },
  {
    name: 'SEQUENCE',
    category: 'Dynamic Arrays & Lambda',
    syntax: '=SEQUENCE(rows, [columns], [start], [step])',
    purposeEn: 'Generates an array of sequential numbers automatically.',
    purposeHa: 'Tana ƙirƙirar jerin lambobi (1, 2, 3...) kai tsaye.',
    example: '=SEQUENCE(12, 1, 1, 1)',
  },
  {
    name: 'VSTACK',
    category: 'Dynamic Arrays & Lambda',
    syntax: '=VSTACK(array1, [array2], ...)',
    purposeEn: 'Appends multiple tables or ranges vertically into one stacked array.',
    purposeHa: 'Tana haɗa tebura da yawa a tsaye su zama ɗaya.',
    example: '=VSTACK(Jan!A2:D20, Feb!A2:D20)',
  },
  {
    name: 'HSTACK',
    category: 'Dynamic Arrays & Lambda',
    syntax: '=HSTACK(array1, [array2], ...)',
    purposeEn: 'Combines multiple ranges side-by-side horizontally.',
    purposeHa: 'Tana haɗa tebura a kwance gefe da gefe.',
    example: '=HSTACK(A2:B10, D2:E10)',
  },
  {
    name: 'TAKE',
    category: 'Dynamic Arrays & Lambda',
    syntax: '=TAKE(array, rows, [columns])',
    purposeEn: 'Returns the first or last N rows/columns from an array.',
    purposeHa: 'Tana ɗaukar layukan farko ko na ƙarshe daga tebur.',
    example: '=TAKE(SORT(A2:C50, 3, -1), 5)',
  },
  {
    name: 'DROP',
    category: 'Dynamic Arrays & Lambda',
    syntax: '=DROP(array, rows, [columns])',
    purposeEn: 'Removes a specified number of rows or columns from the start or end of an array.',
    purposeHa: 'Tana cire adadin layuka daga farko ko ƙarshe.',
    example: '=DROP(A1:D50, 1)',
  },
  {
    name: 'LET',
    category: 'Dynamic Arrays & Lambda',
    syntax: '=LET(name1, name_value1, calculation_or_name2, ...)',
    purposeEn: 'Assigns readable variable names to intermediate results inside a formula for speed and clarity.',
    purposeHa: 'Tana ba da damar sanya suna ga ƙididdiga a cikin formula don ta yi sauri da sauƙin karantawa.',
    example: '=LET(total, SUM(B2:B20), IF(total>1000, total*0.9, total))',
  },
  {
    name: 'LAMBDA',
    category: 'Dynamic Arrays & Lambda',
    syntax: '=LAMBDA([parameter1, ...], calculation)',
    purposeEn: 'Creates custom reusable Excel functions without VBA macros (save via Name Manager).',
    purposeHa: 'Tana ba ka damar ƙirƙirar sabuwar formula ta kanka ba tare da VBA ba.',
    example: '=LAMBDA(price, tax, price*(1+tax))(100, 0.075)',
  },
  {
    name: 'BYROW',
    category: 'Dynamic Arrays & Lambda',
    syntax: '=BYROW(array, LAMBDA(row, ...))',
    purposeEn: 'Applies a LAMBDA function to each row in an array and returns one result per row.',
    purposeHa: 'Tana gudanar da LAMBDA a kan kowane row daban-daban.',
    example: '=BYROW(B2:E10, LAMBDA(r, SUM(r)))',
  },

  // 3. Logical & Error Handling
  {
    name: 'IF',
    category: 'Logical & Error Handling',
    syntax: '=IF(logical_test, value_if_true, [value_if_false])',
    purposeEn: 'Tests a condition and returns one result if TRUE and another if FALSE.',
    purposeHa: 'Tana gwada sharaɗi: idan gaskiya ne ta ba da wani sakamako, idan ba haka ba ta ba da wani.',
    example: '=IF(B2>=50, "Pass", "Fail")',
  },
  {
    name: 'IFS',
    category: 'Logical & Error Handling',
    syntax: '=IFS(test1, value1, [test2, value2], ...)',
    purposeEn: 'Evaluates multiple conditions in order cleanly without nested IFs.',
    purposeHa: 'Tana duba sharaɗaɗɗai da yawa a jere ba tare da rubuta IF da yawa a ciki ba.',
    example: '=IFS(A2>=80, "A", A2>=70, "B", A2>=60, "C", TRUE, "F")',
  },
  {
    name: 'AND',
    category: 'Logical & Error Handling',
    syntax: '=AND(logical1, [logical2], ...)',
    purposeEn: 'Returns TRUE only if ALL conditions are true.',
    purposeHa: 'Tana mayar da TRUE idan dukkan sharaɗaɗɗai sun cika.',
    example: '=IF(AND(B2>=50, C2>=75), "Eligible", "Hold")',
  },
  {
    name: 'OR',
    category: 'Logical & Error Handling',
    syntax: '=OR(logical1, [logical2], ...)',
    purposeEn: 'Returns TRUE if AT LEAST ONE condition is true.',
    purposeHa: 'Tana mayar da TRUE idan ko ɗaya daga cikin sharaɗaɗɗan ya cika.',
    example: '=IF(OR(A2="Admin", A2="Master"), "Full", "Standard")',
  },
  {
    name: 'NOT',
    category: 'Logical & Error Handling',
    syntax: '=NOT(logical)',
    purposeEn: 'Reverses TRUE to FALSE and FALSE to TRUE.',
    purposeHa: 'Tana juya TRUE zuwa FALSE ko akasin haka.',
    example: '=IF(NOT(ISBLANK(A2)), "Filled", "Empty")',
  },
  {
    name: 'SWITCH',
    category: 'Logical & Error Handling',
    syntax: '=SWITCH(expression, value1, result1, [value2, result2], ..., [default])',
    purposeEn: 'Matches one expression against exact value cases and returns the matching result.',
    purposeHa: 'Tana gwada ƙima da zaɓuka kai tsaye ta fitar da amsa.',
    example: '=SWITCH(A2, 1, "Jan", 2, "Feb", 3, "Mar", "Other")',
  },
  {
    name: 'IFERROR',
    category: 'Logical & Error Handling',
    syntax: '=IFERROR(value, value_if_error)',
    purposeEn: 'Catches any Excel error (#N/A, #DIV/0!, #VALUE!, #REF!) and returns a clean fallback value.',
    purposeHa: 'Tana kama duk wani kuskure (#DIV/0!, #N/A, #VALUE!) ta mayar da sako mai kyau.',
    example: '=IFERROR(A2/B2, 0)',
  },
  {
    name: 'IFNA',
    category: 'Logical & Error Handling',
    syntax: '=IFNA(value, value_if_na)',
    purposeEn: 'Catches only #N/A lookup-not-found errors while leaving real syntax/math errors visible.',
    purposeHa: 'Tana kama kuskuren #N/A kawai ba tare da ɓoye sauran kurakurai ba.',
    example: '=IFNA(VLOOKUP(A2, D:E, 2, FALSE), "Missing ID")',
  },
  {
    name: 'ISBLANK',
    category: 'Logical & Error Handling',
    syntax: '=ISBLANK(value)',
    purposeEn: 'Checks whether a cell is completely empty.',
    purposeHa: 'Tana duba ko sel fanko yake babu komai.',
    example: '=IF(ISBLANK(B2), "Required", B2)',
  },
  {
    name: 'ISNUMBER',
    category: 'Logical & Error Handling',
    syntax: '=ISNUMBER(value)',
    purposeEn: 'Returns TRUE if the value is numeric (useful with SEARCH to test text containment).',
    purposeHa: 'Tana tantance ko lamba ce a cikin sel.',
    example: '=ISNUMBER(SEARCH("Kano", A2))',
  },

  // 4. Math, Aggregation & Conditional
  {
    name: 'SUM',
    category: 'Math, Aggregation & Conditional',
    syntax: '=SUM(number1, [number2], ...)',
    purposeEn: 'Adds all numeric values in specified cells or ranges.',
    purposeHa: 'Tana haɗa (tarawa) lambobi a cikin sel ko jeri.',
    example: '=SUM(B2:B50)',
  },
  {
    name: 'SUMIF',
    category: 'Math, Aggregation & Conditional',
    syntax: '=SUMIF(range, criteria, [sum_range])',
    purposeEn: 'Sums values matching a single condition.',
    purposeHa: 'Tana tara lambobi waɗanda suka cika sharaɗi guda ɗaya.',
    example: '=SUMIF(A2:A50, "Sales", C2:C50)',
  },
  {
    name: 'SUMIFS',
    category: 'Math, Aggregation & Conditional',
    syntax: '=SUMIFS(sum_range, criteria_range1, criteria1, [criteria_range2, criteria2], ...)',
    purposeEn: 'Sums values matching multiple AND conditions (sum_range comes first!).',
    purposeHa: 'Tana tara lambobi bisa sharaɗaɗɗai da yawa a lokaci guda.',
    example: '=SUMIFS(D2:D100, A2:A100, "Kano", B2:B100, ">=2026-01-01")',
  },
  {
    name: 'SUMPRODUCT',
    category: 'Math, Aggregation & Conditional',
    syntax: '=SUMPRODUCT(array1, [array2], ...)',
    purposeEn: 'Multiplies corresponding array elements and sums the products (ideal for weighted averages and complex multi-criteria sums).',
    purposeHa: 'Tana ninka jeri da jeri sannan ta haɗa jimillarsu.',
    example: '=SUMPRODUCT(B2:B20, C2:C20)',
  },
  {
    name: 'AVERAGE',
    category: 'Math, Aggregation & Conditional',
    syntax: '=AVERAGE(number1, [number2], ...)',
    purposeEn: 'Calculates the arithmetic mean of numbers (ignores text and blank cells).',
    purposeHa: 'Tana ƙididdige matsakaicin adadi (mean).',
    example: '=AVERAGE(C2:C40)',
  },
  {
    name: 'AVERAGEIF',
    category: 'Math, Aggregation & Conditional',
    syntax: '=AVERAGEIF(range, criteria, [average_range])',
    purposeEn: 'Averages cells matching a single condition.',
    purposeHa: 'Tana nemo matsakaici ga bayanan da suka cika sharaɗi ɗaya.',
    example: '=AVERAGEIF(A2:A50, "Female", D2:D50)',
  },
  {
    name: 'AVERAGEIFS',
    category: 'Math, Aggregation & Conditional',
    syntax: '=AVERAGEIFS(average_range, criteria_range1, criteria1, ...)',
    purposeEn: 'Averages cells matching multiple criteria.',
    purposeHa: 'Tana nemo matsakaici bisa sharaɗaɗɗai da yawa.',
    example: '=AVERAGEIFS(D2:D100, A2:A100, "Science", B2:B100, ">60")',
  },
  {
    name: 'COUNT',
    category: 'Math, Aggregation & Conditional',
    syntax: '=COUNT(value1, [value2], ...)',
    purposeEn: 'Counts cells containing numbers (including dates).',
    purposeHa: 'Tana ƙirga adadin sel masu ɗauke da lambobi kawai.',
    example: '=COUNT(B2:B100)',
  },
  {
    name: 'COUNTA',
    category: 'Math, Aggregation & Conditional',
    syntax: '=COUNTA(value1, [value2], ...)',
    purposeEn: 'Counts all non-empty cells (text, numbers, formulas).',
    purposeHa: 'Tana ƙirga duk sel da ba fanko suke ba (rubutu ko lamba).',
    example: '=COUNTA(A2:A100)',
  },
  {
    name: 'COUNTBLANK',
    category: 'Math, Aggregation & Conditional',
    syntax: '=COUNTBLANK(range)',
    purposeEn: 'Counts empty cells in a range.',
    purposeHa: 'Tana ƙirga sel marasa komai a ciki.',
    example: '=COUNTBLANK(A2:A100)',
  },
  {
    name: 'COUNTIF',
    category: 'Math, Aggregation & Conditional',
    syntax: '=COUNTIF(range, criteria)',
    purposeEn: 'Counts cells meeting one condition.',
    purposeHa: 'Tana ƙirga sel da suka dace da sharaɗi guda.',
    example: '=COUNTIF(B2:B100, "Paid")',
  },
  {
    name: 'COUNTIFS',
    category: 'Math, Aggregation & Conditional',
    syntax: '=COUNTIFS(criteria_range1, criteria1, [criteria_range2, criteria2], ...)',
    purposeEn: 'Counts rows meeting multiple criteria simultaneously.',
    purposeHa: 'Tana ƙirga layukan da suka cika sharaɗaɗɗai da yawa.',
    example: '=COUNTIFS(A2:A100, "Paid", C2:C100, ">1000")',
  },
  {
    name: 'MAX',
    category: 'Math, Aggregation & Conditional',
    syntax: '=MAX(number1, [number2], ...)',
    purposeEn: 'Returns the largest numeric value.',
    purposeHa: 'Tana nemo lamba mafi girma.',
    example: '=MAX(C2:C100)',
  },
  {
    name: 'MAXIFS',
    category: 'Math, Aggregation & Conditional',
    syntax: '=MAXIFS(max_range, criteria_range1, criteria1, ...)',
    purposeEn: 'Returns the maximum value matching criteria.',
    purposeHa: 'Tana nemo lamba mafi girma ƙarƙashin sharaɗi.',
    example: '=MAXIFS(C2:C100, A2:A100, "North")',
  },
  {
    name: 'MIN',
    category: 'Math, Aggregation & Conditional',
    syntax: '=MIN(number1, [number2], ...)',
    purposeEn: 'Returns the smallest numeric value.',
    purposeHa: 'Tana nemo lamba mafi ƙanƙanta.',
    example: '=MIN(C2:C100)',
  },
  {
    name: 'MINIFS',
    category: 'Math, Aggregation & Conditional',
    syntax: '=MINIFS(min_range, criteria_range1, criteria1, ...)',
    purposeEn: 'Returns the minimum value matching criteria.',
    purposeHa: 'Tana nemo lamba mafi ƙanƙanta ƙarƙashin sharaɗi.',
    example: '=MINIFS(C2:C100, A2:A100, "North")',
  },
  {
    name: 'ROUND',
    category: 'Math, Aggregation & Conditional',
    syntax: '=ROUND(number, num_digits)',
    purposeEn: 'Rounds a number to the specified number of decimal places.',
    purposeHa: 'Tana rage ko daidaita adadin lambobin baya ga digo (decimal).',
    example: '=ROUND(A2*1.075, 2)',
  },
  {
    name: 'ROUNDUP',
    category: 'Math, Aggregation & Conditional',
    syntax: '=ROUNDUP(number, num_digits)',
    purposeEn: 'Always rounds away from zero.',
    purposeHa: 'Tana ɗaga lamba zuwa sama ko da ƙasa da 0.5 take.',
    example: '=ROUNDUP(4.12, 1)',
  },
  {
    name: 'ROUNDDOWN',
    category: 'Math, Aggregation & Conditional',
    syntax: '=ROUNDDOWN(number, num_digits)',
    purposeEn: 'Always rounds toward zero.',
    purposeHa: 'Tana sauke lamba zuwa ƙasa.',
    example: '=ROUNDDOWN(4.89, 1)',
  },
  {
    name: 'MROUND',
    category: 'Math, Aggregation & Conditional',
    syntax: '=MROUND(number, multiple)',
    purposeEn: 'Rounds a number to the nearest specified multiple (e.g., nearest 5 or 50).',
    purposeHa: 'Tana daidaita lamba zuwa kusa da ninki (kamar 5 ko 100).',
    example: '=MROUND(A2, 50)',
  },
  {
    name: 'ABS',
    category: 'Math, Aggregation & Conditional',
    syntax: '=ABS(number)',
    purposeEn: 'Returns the absolute (non-negative) value of a number.',
    purposeHa: 'Tana cire alamar ragi (-) ta mayar da lamba tabbatacciya.',
    example: '=ABS(B2-C2)',
  },
  {
    name: 'MOD',
    category: 'Math, Aggregation & Conditional',
    syntax: '=MOD(number, divisor)',
    purposeEn: 'Returns the remainder after division.',
    purposeHa: 'Tana ba da ragowar rabo (remainder).',
    example: '=MOD(17, 5)',
  },
  {
    name: 'SUBTOTAL',
    category: 'Math, Aggregation & Conditional',
    syntax: '=SUBTOTAL(function_num, ref1, ...)',
    purposeEn: 'Computes totals (9=SUM, 109=SUM ignoring hidden rows, 1=AVERAGE, 3=COUNTA) respecting AutoFilters.',
    purposeHa: 'Tana lissafa jimilla tana kiyaye tacewa (AutoFilter) ba tare da haɗa layukan da aka ɓoye ba.',
    example: '=SUBTOTAL(109, D2:D200)',
  },
  {
    name: 'AGGREGATE',
    category: 'Math, Aggregation & Conditional',
    syntax: '=AGGREGATE(function_num, options, array, [k])',
    purposeEn: 'Performs calculations while optionally ignoring hidden rows and nested error values.',
    purposeHa: 'Tana lissafi tana watsi da sel masu kuskure ko ɓoyayyun layuka.',
    example: '=AGGREGATE(9, 6, D2:D100)',
  },
  {
    name: 'RANDBETWEEN',
    category: 'Math, Aggregation & Conditional',
    syntax: '=RANDBETWEEN(bottom, top)',
    purposeEn: 'Generates a random integer between bottom and top inclusive.',
    purposeHa: 'Tana ba da lamba ba tare da zaɓi ba tsakanin ƙarami da babba.',
    example: '=RANDBETWEEN(1000, 9999)',
  },

  // 5. Text & String Manipulation
  {
    name: 'TEXTJOIN',
    category: 'Text & String Manipulation',
    syntax: '=TEXTJOIN(delimiter, ignore_empty, text1, [text2], ...)',
    purposeEn: 'Joins multiple strings/cells using a separator while optionally skipping blank cells.',
    purposeHa: 'Tana haɗa rubutu daga sel da yawa tare da sanya alamar raba su (kamar waƙafi) tana tsallake sel fanko.',
    example: '=TEXTJOIN(", ", TRUE, A2:A10)',
  },
  {
    name: 'CONCAT',
    category: 'Text & String Manipulation',
    syntax: '=CONCAT(text1, [text2], ...)',
    purposeEn: 'Combines text from ranges or strings without delimiter.',
    purposeHa: 'Tana haɗa rubutu waje guda.',
    example: '=CONCAT(A2, " ", B2)',
  },
  {
    name: 'TEXTSPLIT',
    category: 'Text & String Manipulation',
    syntax: '=TEXTSPLIT(text, col_delimiter, [row_delimiter], [ignore_empty])',
    purposeEn: 'Splits text into rows or columns across dynamic array cells by delimiter.',
    purposeHa: 'Tana raba rubutu zuwa sel daban-daban ta amfani da waƙafi ko sarari.',
    example: '=TEXTSPLIT(A2, ",")',
  },
  {
    name: 'TEXTBEFORE',
    category: 'Text & String Manipulation',
    syntax: '=TEXTBEFORE(text, delimiter, [instance_num])',
    purposeEn: 'Extracts text appearing before a specified character or delimiter.',
    purposeHa: 'Tana ɗauko rubutun da ke gaban wata alama (kamar @ a email).',
    example: '=TEXTBEFORE(A2, "@")',
  },
  {
    name: 'TEXTAFTER',
    category: 'Text & String Manipulation',
    syntax: '=TEXTAFTER(text, delimiter, [instance_num])',
    purposeEn: 'Extracts text appearing after a specified delimiter.',
    purposeHa: 'Tana ɗauko rubutun da ke bayan wata alama.',
    example: '=TEXTAFTER(A2, "@")',
  },
  {
    name: 'LEFT',
    category: 'Text & String Manipulation',
    syntax: '=LEFT(text, [num_chars])',
    purposeEn: 'Extracts N characters from the start (left) of text.',
    purposeHa: 'Tana ɗauko haruffa daga gefen hagu na rubutu.',
    example: '=LEFT(A2, 4)',
  },
  {
    name: 'RIGHT',
    category: 'Text & String Manipulation',
    syntax: '=RIGHT(text, [num_chars])',
    purposeEn: 'Extracts N characters from the end (right) of text.',
    purposeHa: 'Tana ɗauko haruffa daga gefen dama na rubutu.',
    example: '=RIGHT(A2, 4)',
  },
  {
    name: 'MID',
    category: 'Text & String Manipulation',
    syntax: '=MID(text, start_num, num_chars)',
    purposeEn: 'Extracts characters from the middle of text starting at a position.',
    purposeHa: 'Tana ɗauko haruffa daga tsakiyar rubutu.',
    example: '=MID(A2, 5, 3)',
  },
  {
    name: 'LEN',
    category: 'Text & String Manipulation',
    syntax: '=LEN(text)',
    purposeEn: 'Counts total characters in a string including spaces.',
    purposeHa: 'Tana ƙirga yawan haruffa da sarari a cikin rubutu.',
    example: '=LEN(TRIM(A2))',
  },
  {
    name: 'FIND',
    category: 'Text & String Manipulation',
    syntax: '=FIND(find_text, within_text, [start_num])',
    purposeEn: 'Case-sensitive search returning character position of substring.',
    purposeHa: 'Tana gano matsayin kalma tana lura da babba/ƙaramin baƙi.',
    example: '=FIND("-", A2)',
  },
  {
    name: 'SEARCH',
    category: 'Text & String Manipulation',
    syntax: '=SEARCH(find_text, within_text, [start_num])',
    purposeEn: 'Case-insensitive search supporting wildcards (* and ?).',
    purposeHa: 'Tana binciken rubutu ba tare da damuwa da babba ko ƙaramin baƙi ba.',
    example: '=SEARCH("invoice", A2)',
  },
  {
    name: 'SUBSTITUTE',
    category: 'Text & String Manipulation',
    syntax: '=SUBSTITUTE(text, old_text, new_text, [instance_num])',
    purposeEn: 'Replaces occurrences of specific text inside a string.',
    purposeHa: 'Tana musanya wata kalma da wata a cikin rubutu.',
    example: '=SUBSTITUTE(A2, "-", "/")',
  },
  {
    name: 'TRIM',
    category: 'Text & String Manipulation',
    syntax: '=TRIM(text)',
    purposeEn: 'Removes extra leading, trailing, and duplicate spaces between words.',
    purposeHa: 'Tana goge sarari mai yawa da ke farko, tsakiya, ko ƙarshen rubutu.',
    example: '=TRIM(A2)',
  },
  {
    name: 'PROPER',
    category: 'Text & String Manipulation',
    syntax: '=PROPER(text)',
    purposeEn: 'Capitalizes the first letter of each word (Title Case).',
    purposeHa: 'Tana mayar da harafin farko na kowace kalma ya zama babban baƙi.',
    example: '=PROPER(TRIM(A2))',
  },
  {
    name: 'UPPER',
    category: 'Text & String Manipulation',
    syntax: '=UPPER(text)',
    purposeEn: 'Converts text to ALL UPPERCASE.',
    purposeHa: 'Tana mayar da rubutu gaba ɗaya zuwa manyan baƙaƙe.',
    example: '=UPPER(A2)',
  },
  {
    name: 'LOWER',
    category: 'Text & String Manipulation',
    syntax: '=LOWER(text)',
    purposeEn: 'Converts text to all lowercase.',
    purposeHa: 'Tana mayar da rubutu zuwa ƙananan baƙaƙe.',
    example: '=LOWER(A2)',
  },
  {
    name: 'TEXT',
    category: 'Text & String Manipulation',
    syntax: '=TEXT(value, format_text)',
    purposeEn: 'Formats numbers or dates as custom-formatted text strings.',
    purposeHa: 'Tana tsara lamba ko kwanan wata su fito a tsarin da kake so.',
    example: '=TEXT(TODAY(), "dd-mmm-yyyy")',
  },
  {
    name: 'VALUE',
    category: 'Text & String Manipulation',
    syntax: '=VALUE(text)',
    purposeEn: 'Converts numeric text strings into real numbers.',
    purposeHa: 'Tana mayar da rubutun lamba ya zama ainihin lamba don lissafi.',
    example: '=VALUE(TRIM(A2))',
  },

  // 6. Date & Time
  {
    name: 'TODAY',
    category: 'Date & Time',
    syntax: '=TODAY()',
    purposeEn: 'Returns current system date dynamically.',
    purposeHa: 'Tana ba da kwanan watan yau kai tsaye.',
    example: '=TODAY()',
  },
  {
    name: 'NOW',
    category: 'Date & Time',
    syntax: '=NOW()',
    purposeEn: 'Returns current system date and time.',
    purposeHa: 'Tana ba da kwanan wata da agogon yanzu.',
    example: '=NOW()',
  },
  {
    name: 'DATE',
    category: 'Date & Time',
    syntax: '=DATE(year, month, day)',
    purposeEn: 'Builds a valid Excel date serial from year, month, and day numbers.',
    purposeHa: 'Tana gina kwanan wata daga shekara, wata, da rana.',
    example: '=DATE(2026, 11, 24)',
  },
  {
    name: 'EDATE',
    category: 'Date & Time',
    syntax: '=EDATE(start_date, months)',
    purposeEn: 'Shifts a date forward or backward by an exact number of months.',
    purposeHa: 'Tana ƙara ko rage watanni a kan kwanan wata.',
    example: '=EDATE(A2, 6)',
  },
  {
    name: 'EOMONTH',
    category: 'Date & Time',
    syntax: '=EOMONTH(start_date, months)',
    purposeEn: 'Returns the last day of the month N months away.',
    purposeHa: 'Tana nemo ranar ƙarshen wata.',
    example: '=EOMONTH(TODAY(), 0)',
  },
  {
    name: 'DATEDIF',
    category: 'Date & Time',
    syntax: '=DATEDIF(start_date, end_date, unit)',
    purposeEn: 'Calculates age or duration between two dates ("Y"=years, "M"=months, "D"=days, "YM", "MD").',
    purposeHa: 'Tana lissafa tazarar shekaru, watanni, ko kwanaki tsakanin kwanakin wata biyu (kamar shekarun haihuwa).',
    example: '=DATEDIF(A2, TODAY(), "Y")',
  },
  {
    name: 'NETWORKDAYS',
    category: 'Date & Time',
    syntax: '=NETWORKDAYS(start_date, end_date, [holidays])',
    purposeEn: 'Counts working weekdays (Mon–Fri) between two dates excluding optional holidays.',
    purposeHa: 'Tana ƙirga kwanakin aiki (banda Asabar da Lahadi da hutun ƙasa).',
    example: '=NETWORKDAYS(A2, B2, $H$2:$H$10)',
  },
  {
    name: 'WORKDAY',
    category: 'Date & Time',
    syntax: '=WORKDAY(start_date, days, [holidays])',
    purposeEn: 'Finds the future or past business date after adding N working days.',
    purposeHa: 'Tana gano ranar aiki ta gaba bayan ƙara adadin ranakun aiki.',
    example: '=WORKDAY(TODAY(), 10)',
  },
  {
    name: 'YEAR',
    category: 'Date & Time',
    syntax: '=YEAR(serial_number)',
    purposeEn: 'Extracts the 4-digit year from a date.',
    purposeHa: 'Tana ciro shekara daga kwanan wata.',
    example: '=YEAR(A2)',
  },
  {
    name: 'MONTH',
    category: 'Date & Time',
    syntax: '=MONTH(serial_number)',
    purposeEn: 'Extracts the month (1–12) from a date.',
    purposeHa: 'Tana ciro lambar wata (1–12) daga kwanan wata.',
    example: '=MONTH(A2)',
  },
  {
    name: 'DAY',
    category: 'Date & Time',
    syntax: '=DAY(serial_number)',
    purposeEn: 'Extracts the day of month (1–31) from a date.',
    purposeHa: 'Tana ciro rana (1–31) daga kwanan wata.',
    example: '=DAY(A2)',
  },

  // 7. Financial & Accounting
  {
    name: 'PMT',
    category: 'Financial & Accounting',
    syntax: '=PMT(rate, nper, pv, [fv], [type])',
    purposeEn: 'Calculates periodic loan or mortgage payment (use annual_rate/12 and years*12 for monthly payments).',
    purposeHa: 'Tana lissafa kuɗin biyan bashi na wata-wata ko shekara.',
    example: '=PMT(0.12/12, 36, -1000000)',
  },
  {
    name: 'IPMT',
    category: 'Financial & Accounting',
    syntax: '=IPMT(rate, per, nper, pv, [fv], [type])',
    purposeEn: 'Interest portion of a loan payment for a specific period.',
    purposeHa: 'Tana nuna adadin kuɗin ruwa a cikin biyan bashi na wani wata.',
    example: '=IPMT(0.12/12, 1, 36, -1000000)',
  },
  {
    name: 'PPMT',
    category: 'Financial & Accounting',
    syntax: '=PPMT(rate, per, nper, pv, [fv], [type])',
    purposeEn: 'Principal portion of a loan payment for a specific period.',
    purposeHa: 'Tana nuna ainihin uwar kuɗin da ake ragewa a cikin biyan bashi.',
    example: '=PPMT(0.12/12, 1, 36, -1000000)',
  },
  {
    name: 'FV',
    category: 'Financial & Accounting',
    syntax: '=FV(rate, nper, pmt, [pv], [type])',
    purposeEn: 'Calculates Future Value of an investment or savings plan.',
    purposeHa: 'Tana lissafa jimillar kuɗin ajiya ko jari a gaba.',
    example: '=FV(0.08/12, 60, -50000, 0)',
  },
  {
    name: 'PV',
    category: 'Financial & Accounting',
    syntax: '=PV(rate, nper, pmt, [fv], [type])',
    purposeEn: 'Calculates Present Value of future cash flows or annuity.',
    purposeHa: 'Tana lissafa darajar kuɗin gaba a yanzu.',
    example: '=PV(0.08/12, 60, -50000)',
  },
  {
    name: 'NPV',
    category: 'Financial & Accounting',
    syntax: '=NPV(rate, value1, [value2], ...)',
    purposeEn: 'Net Present Value of equal-interval cash flows (add initial outflow outside NPV).',
    purposeHa: 'Tana tantance ribar jari ta kuɗin yau (Net Present Value).',
    example: '=NPV(0.10, B3:B7) + B2',
  },
  {
    name: 'XNPV',
    category: 'Financial & Accounting',
    syntax: '=XNPV(rate, values, dates)',
    purposeEn: 'Net Present Value for irregular cash flow dates.',
    purposeHa: 'Tana lissafa NPV ga ranakun kuɗi marasa daidaito.',
    example: '=XNPV(0.10, B2:B6, A2:A6)',
  },
  {
    name: 'IRR',
    category: 'Financial & Accounting',
    syntax: '=IRR(values, [guess])',
    purposeEn: 'Internal Rate of Return for periodic cash flows.',
    purposeHa: 'Tana lissafa ƙimar ribar jari (Internal Rate of Return).',
    example: '=IRR(B2:B7)',
  },
  {
    name: 'XIRR',
    category: 'Financial & Accounting',
    syntax: '=XIRR(values, dates, [guess])',
    purposeEn: 'Internal Rate of Return for irregular cash flow dates.',
    purposeHa: 'Tana lissafa IRR ga kwanakin shiga da fita daban-daban.',
    example: '=XIRR(B2:B6, A2:A6)',
  },
  {
    name: 'RATE',
    category: 'Financial & Accounting',
    syntax: '=RATE(nper, pmt, pv, [fv], [type], [guess])',
    purposeEn: 'Calculates periodic interest rate of a loan or annuity.',
    purposeHa: 'Tana gano ƙimar ruwa na kowane zango.',
    example: '=RATE(36, -33214, 1000000)*12',
  },
  {
    name: 'SLN',
    category: 'Financial & Accounting',
    syntax: '=SLN(cost, salvage, life)',
    purposeEn: 'Straight-line depreciation per period.',
    purposeHa: 'Tana lissafa raguwar darajar kaya (depreciation) daidai-wa-daida.',
    example: '=SLN(500000, 50000, 5)',
  },

  // 8. Statistical & Database
  {
    name: 'RANK.EQ',
    category: 'Statistical & Database',
    syntax: '=RANK.EQ(number, ref, [order])',
    purposeEn: 'Ranks a number within a list (order 0 = highest is #1, 1 = lowest is #1).',
    purposeHa: 'Tana ba da matsayi (1st, 2nd, 3rd...) a jeri kamar sakamakon jarabawa.',
    example: '=RANK.EQ(B2, $B$2:$B$50, 0)',
  },
  {
    name: 'LARGE',
    category: 'Statistical & Database',
    syntax: '=LARGE(array, k)',
    purposeEn: 'Returns the k-th largest value (e.g., 2nd highest score).',
    purposeHa: 'Tana nemo lamba ta k mafi girma (misali ta biyu ko ta uku).',
    example: '=LARGE(B2:B50, 2)',
  },
  {
    name: 'SMALL',
    category: 'Statistical & Database',
    syntax: '=SMALL(array, k)',
    purposeEn: 'Returns the k-th smallest value.',
    purposeHa: 'Tana nemo lamba ta k mafi ƙanƙanta.',
    example: '=SMALL(B2:B50, 3)',
  },
  {
    name: 'MEDIAN',
    category: 'Statistical & Database',
    syntax: '=MEDIAN(number1, [number2], ...)',
    purposeEn: 'Returns the middle number in a sorted dataset.',
    purposeHa: 'Tana nemo lambar da ke tsakiya idan an jera lambobi.',
    example: '=MEDIAN(C2:C50)',
  },
  {
    name: 'MODE.SNGL',
    category: 'Statistical & Database',
    syntax: '=MODE.SNGL(number1, [number2], ...)',
    purposeEn: 'Returns the most frequently occurring number.',
    purposeHa: 'Tana nemo lambar da ta fi yawan maimaituwa.',
    example: '=MODE.SNGL(C2:C50)',
  },
  {
    name: 'STDEV.S',
    category: 'Statistical & Database',
    syntax: '=STDEV.S(number1, [number2], ...)',
    purposeEn: 'Sample standard deviation measuring data spread.',
    purposeHa: 'Tana auna yadda bayanai suka bazu daga matsakaici.',
    example: '=STDEV.S(C2:C50)',
  },
  {
    name: 'CORREL',
    category: 'Statistical & Database',
    syntax: '=CORREL(array1, array2)',
    purposeEn: 'Pearson correlation coefficient (-1 to +1) between two numeric arrays.',
    purposeHa: 'Tana auna alaƙar da ke tsakanin jeri biyu na lambobi.',
    example: '=CORREL(A2:A50, B2:B50)',
  },
  {
    name: 'FORECAST.LINEAR',
    category: 'Statistical & Database',
    syntax: '=FORECAST.LINEAR(x, known_y_s, known_x_s)',
    purposeEn: 'Predicts a future y value using linear regression.',
    purposeHa: 'Tana hasashen darajar gaba bisa bayanan baya.',
    example: '=FORECAST.LINEAR(13, B2:B13, A2:A13)',
  },
  {
    name: 'DSUM',
    category: 'Statistical & Database',
    syntax: '=DSUM(database, field, criteria)',
    purposeEn: 'Sums a column in a structured table matching a criteria table range.',
    purposeHa: 'Tana haɗa adadi a teburin database bisa sharaɗin wani tebur daban.',
    example: '=DSUM(A1:D100, "Amount", F1:G2)',
  },
  {
    name: 'FORMULATEXT',
    category: 'Statistical & Database',
    syntax: '=FORMULATEXT(reference)',
    purposeEn: 'Displays the underlying formula text stored in another cell.',
    purposeHa: 'Tana nuna rubutun formula da ke cikin wani sel.',
    example: '=FORMULATEXT(C2)',
  },
];

export const OFFICE_APP_GUIDES: readonly OfficeAppGuide[] = [
  {
    id: 'ms-excel',
    appId: 'excel',
    title: 'Microsoft Excel — Complete Formulas, Analysis, PivotTables, Power Query & VBA',
    hausaTitle: 'Microsoft Excel — Cikakken Ilimin Formulas, Tebur, PivotTable da Bincike',
    summary:
      'Covers every Excel formula family (Lookup, Dynamic Arrays, Logical, Math, Text, Date/Time, Financial, Statistical), cell referencing ($A$1), Excel Tables (Ctrl+T), PivotTables, Power Query, DAX/Power Pivot, Conditional Formatting, Data Validation, error debugging, and VBA macros.',
    coreModules: [
      {
        topic: 'Cell Referencing & Named Ranges',
        details: 'Relative (A1), Absolute ($A$1 — locked with F4), Mixed ($A1 column-locked / A$1 row-locked), 3D Sheet refs (Jan:Dec!B2), Structured Table refs (Sales[Amount]).',
        hausaNote: 'Danna F4 don kulle sel ($A$1) kada ya matsa idan kana jan formula zuwa ƙasa.',
      },
      {
        topic: 'PivotTables, Slicers & Charts',
        details: 'Convert source data to Excel Table (Ctrl+T) -> Insert > PivotTable -> drag Fields to Rows, Columns, Values (Sum/Count/% of Total), Filters + Slicers & Timelines.',
        hausaNote: 'PivotTable tana taƙaita dubban bayanai zuwa rahoto mai kyau cikin daƙiƙa ba tare da rubuta formula mai wahala ba.',
      },
      {
        topic: 'Power Query (Get & Transform) & Power Pivot (DAX)',
        details: 'Data > Get Data -> clean blanks, Split Columns, Unpivot Other Columns, Merge/Append tables, Load to Data Model, and compute DAX measures like CALCULATE() & SUMX().',
        hausaNote: 'Power Query tana gyara bayanai marasa tsari ta haɗa fayiloli da yawa kai tsaye duk lokacin da ka danna Refresh.',
      },
      {
        topic: 'Data Validation & Conditional Formatting',
        details: 'Data > Data Validation > List (dropdowns) or Custom formula (e.g. =COUNTIF($A$2:$A$100,A2)=1 to block duplicates); Home > Conditional Formatting for rule-based highlights.',
        hausaNote: 'Data Validation yana hana shigar da kuskure kuma yana samar da jerin zaɓi (Dropdown List).',
      },
      {
        topic: 'Excel Error Codes Diagnostics',
        details: '#N/A (not found — check spaces/TRIM or exact match 0/FALSE), #VALUE! (wrong data type), #REF! (deleted reference), #DIV/0! (divide by zero), #NAME? (misspelled formula), #SPILL! (dynamic array blocked by non-empty cells), #CALC! (empty array/calc failure).',
        hausaNote: 'Idan #N/A ya fito a VLOOKUP/XLOOKUP, duba ko akwai sarari mai yawa (TRIM) ko lamba tana matsayin rubutu.',
      },
    ],
    essentialShortcuts: [
      { shortcut: 'F4', action: 'Toggle Absolute / Mixed Cell Reference ($A$1)' },
      { shortcut: 'Ctrl + T', action: 'Convert Range into Dynamic Excel Table' },
      { shortcut: 'Alt + =', action: 'AutoSum selected rows or columns' },
      { shortcut: 'Ctrl + Shift + L', action: 'Toggle AutoFilter arrows' },
      { shortcut: 'Ctrl + E', action: 'Flash Fill pattern extraction' },
      { shortcut: 'Ctrl + 1', action: 'Open Format Cells dialog' },
      { shortcut: 'Ctrl + ; / Ctrl + Shift + :', action: 'Insert Today Date / Current Time' },
      { shortcut: 'Alt + Enter', action: 'Insert line break inside a cell' },
      { shortcut: 'Ctrl + `', action: 'Show all worksheet formulas at once' },
    ],
    commonPitfallsAndFixes: [
      {
        issue: 'VLOOKUP returns #N/A even though the value looks identical',
        solution: 'Check trailing spaces with =TRIM(), verify number vs text formatting (VALUE/Text-to-Columns), and confirm 4th argument is FALSE or 0.',
      },
      {
        issue: '#SPILL! error on FILTER, UNIQUE, or XLOOKUP',
        solution: 'Clear any text, spaces, or merged cells inside the spill range below/right of the formula; dynamic arrays do not spill inside merged cells or Excel Tables.',
      },
    ],
    provenance: OFFICE_PROVENANCE('Microsoft Excel Formula & Analytics Mastery'),
  },
  {
    id: 'ms-word',
    appId: 'word',
    title: 'Microsoft Word — Document Formatting, Styles, TOC, Section Breaks & Mail Merge',
    hausaTitle: 'Microsoft Word — Tsara Takardu, Styles, Table of Contents da Mail Merge',
    summary:
      'Covers Ribbon workflows, Styles (Heading 1–3), Automatic Table of Contents, Section Breaks vs Page Breaks, different Header/Footer numbering (Roman i,ii vs Arabic 1,2,3), Tables, Captions, Citations/Bibliography, Mail Merge from Excel, and Track Changes.',
    coreModules: [
      {
        topic: 'Styles & Automatic Table of Contents',
        details: 'Apply Heading 1, Heading 2, Heading 3 from Home > Styles -> References > Table of Contents -> Automatic Table (update with F9 or Update Table).',
        hausaNote: 'Idan ka yi amfani da Heading Styles a kan kanun bayanai, Word zai ƙirƙira Table of Contents da kansa tare da lambobin shafi.',
      },
      {
        topic: 'Section Breaks & Mixed Page Numbering / Orientation',
        details: 'Layout > Breaks > Next Page Section Break -> Header & Footer > disable "Link to Previous" -> Format Page Numbers (i, ii, iii for front matter; restart at 1 for Chapter 1; or flip one page Landscape).',
        hausaNote: 'Section Break (Next Page) da cire "Link to Previous" suna baka damar saka lambobin shafi daban-daban ko juya shafi guda Landscape.',
      },
      {
        topic: 'Mail Merge (Letters, Certificates, Labels from Excel)',
        details: 'Mailings > Start Mail Merge > Select Recipients > Use Existing List (Excel sheet) > Insert Merge Field -> Preview Results -> Finish & Merge.',
        hausaNote: 'Mail Merge yana amfani da sunaye a Excel ya fitar da wasiƙu ko takardun shaida ɗaruruwa a lokaci guda.',
      },
      {
        topic: 'Review, Track Changes & Protection',
        details: 'Review > Track Changes (Ctrl+Shift+E), New Comment, Compare two documents, Restrict Editing, Save As PDF / Password Encrypt Document (File > Info > Protect Document).',
        hausaNote: 'Track Changes yana nuna duk gyaran da aka yi a takarda domin dubawa kafin amincewa.',
      },
    ],
    essentialShortcuts: [
      { shortcut: 'Ctrl + B / I / U', action: 'Bold / Italic / Underline' },
      { shortcut: 'Ctrl + E / L / R / J', action: 'Center / Left / Right / Justify alignment' },
      { shortcut: 'Ctrl + Enter', action: 'Insert Page Break' },
      { shortcut: 'Ctrl + H', action: 'Find and Replace' },
      { shortcut: 'Shift + F3', action: 'Cycle UPPERCASE / lowercase / Title Case' },
      { shortcut: 'Ctrl + Shift + C / V', action: 'Copy / Paste Formatting (Format Painter)' },
      { shortcut: 'Ctrl + Shift + E', action: 'Toggle Track Changes' },
      { shortcut: 'F7', action: 'Spelling & Grammar check' },
    ],
    commonPitfallsAndFixes: [
      {
        issue: 'Changing footer or page number on Chapter 1 overwrites Cover Page / Abstract',
        solution: 'Insert a Next Page Section Break before Chapter 1, double-click Header/Footer in Section 2, uncheck "Link to Previous", then set Start at 1.',
      },
      {
        issue: 'Inserted image pushes paragraphs unpredictably',
        solution: 'Select the image -> Layout Options / Wrap Text -> choose "Square", "Tight", or "Top and Bottom" instead of "In Line with Text".',
      },
    ],
    provenance: OFFICE_PROVENANCE('Microsoft Word Document Engineering'),
  },
  {
    id: 'ms-powerpoint',
    appId: 'powerpoint',
    title: 'Microsoft PowerPoint — Slide Master, Visual Design, Morph, Animations & Presenter View',
    hausaTitle: 'Microsoft PowerPoint — Slide Master, Tsarin Gabatarwa, Morph da Animations',
    summary:
      'Covers 16:9 visual design principles, Slide Master branding, Transitions (including Morph), Animation Pane sequencing, Excel-linked charts, Presenter View, Rehearse Timings, and exporting presentations to PDF or MP4 video.',
    coreModules: [
      {
        topic: 'Slide Master & Global Consistency',
        details: 'View > Slide Master -> edit top parent Master Slide for brand fonts, logo, colors, footer, and slide numbers across every slide layout.',
        hausaNote: 'Slide Master yana ba ka damar sanya logo da salon rubutu sau ɗaya su bayyana a dukkan slides kai tsaye.',
      },
      {
        topic: 'Morph Transition & Animation Sequencing',
        details: 'Duplicate a slide, reposition/resize matching objects (use !!name in Selection Pane for cross-shape Morph), apply Transitions > Morph. Use Animations > Animation Pane (On Click / With Previous / After Previous).',
        hausaNote: 'Morph Transition tana sa hotuna ko siffofi su motsa cikin santsi daga slide ɗaya zuwa na gaba kamar bidiyo.',
      },
      {
        topic: 'Live Presentation & Export',
        details: 'F5 (from start), Shift+F5 (current slide), Alt+F5 (Presenter View with speaker notes & timer), B/W keys (black/white screen), Ctrl+L (laser pointer), File > Export > Create a Video (MP4).',
        hausaNote: 'Presenter View yana nuna maka bayanan sirri (Speaker Notes) da agogo yayin da masu kallo ke ganin slide kawai.',
      },
    ],
    essentialShortcuts: [
      { shortcut: 'F5 / Shift + F5', action: 'Start Slideshow from beginning / current slide' },
      { shortcut: 'Alt + F5', action: 'Start Presenter View' },
      { shortcut: 'Ctrl + M', action: 'Insert new slide' },
      { shortcut: 'Ctrl + D', action: 'Duplicate selected object or slide' },
      { shortcut: 'Ctrl + G / Ctrl + Shift + G', action: 'Group / Ungroup objects' },
      { shortcut: 'B / W', action: 'Blank screen to Black / White during presentation' },
      { shortcut: 'Ctrl + L', action: 'Toggle Laser Pointer during Slide Show' },
    ],
    commonPitfallsAndFixes: [
      {
        issue: 'Embedded video or custom font breaks when presenting on another PC',
        solution: 'Use File > Options > Save > "Embed fonts in the file", or File > Export > Package Presentation / Create Video (MP4) for guaranteed playback.',
      },
    ],
    provenance: OFFICE_PROVENANCE('Microsoft PowerPoint Presentation Design'),
  },
  {
    id: 'ms-outlook-access-onenote',
    appId: 'outlook',
    title: 'Microsoft Outlook, Access, OneNote, Publisher & Microsoft 365 Collaboration',
    hausaTitle: 'Microsoft Outlook, Access, OneNote, Publisher da Aikin Haɗin Gwiwa na 365',
    summary:
      'Covers Outlook email rules/calendars/Quick Steps, Microsoft Access relational databases (Primary/Foreign Keys, SQL Queries, Forms, Reports), OneNote structured notebooks, Publisher print layouts, and OneDrive/Teams real-time co-authoring.',
    coreModules: [
      {
        topic: 'Microsoft Outlook (Mail, Rules, Calendar, Tasks)',
        details: 'Automate inbox sorting with Rules & Quick Steps, schedule meetings via Scheduling Assistant, configure email signatures, Delay Delivery, Categories, and export PST archive backups.',
        hausaNote: 'Outlook Rules suna tace sakonnin email da kansu su tura kowane cikin folda ta musamman.',
      },
      {
        topic: 'Microsoft Access (Relational Database Engine)',
        details: 'Design normalized Tables with AutoNumber Primary Keys & Foreign Keys (1-to-Many with Referential Integrity), write Select/Parameter/Update Queries (SQL & Expression Builder), build Data Entry Forms and printable Reports.',
        hausaNote: 'Microsoft Access manhajar gina ma’ajiyar bayanai (Database) ce mai tebura masu alaƙa, Forms na shigar da bayanai, da Reports na bugawa.',
      },
      {
        topic: 'Microsoft OneNote, Publisher & Microsoft 365',
        details: 'OneNote hierarchy (Notebook > Section > Page) with Ctrl+1 To-Do tags & OCR search; Publisher flyers/certificates with bleed guides; OneDrive/SharePoint AutoSave & Version History co-authoring.',
        hausaNote: 'OneNote tana adana rubutu, murya, da hotuna a cikin littattafan rubutu na dijital; OneDrive kuma tana adana fayiloli a cloud.',
      },
    ],
    essentialShortcuts: [
      { shortcut: 'Ctrl + 1 / 2 / 3 (Outlook)', action: 'Switch between Mail / Calendar / Contacts' },
      { shortcut: 'Ctrl + Shift + M (Outlook)', action: 'Compose new email' },
      { shortcut: 'Ctrl + N / F11 (Access)', action: 'New record / Toggle Navigation Pane' },
      { shortcut: 'Ctrl + 1 (OneNote)', action: 'Toggle To-Do checkbox tag' },
    ],
    commonPitfallsAndFixes: [
      {
        issue: 'Access database throws Referential Integrity error on deleting parent record',
        solution: 'Check Database Tools > Relationships; either delete child records first or enable Cascade Delete Related Records carefully.',
      },
    ],
    provenance: OFFICE_PROVENANCE('Microsoft Outlook, Access, OneNote & 365 Suite'),
  },
];

export function searchOfficeKnowledge(query: string, appFilter?: OfficeAppId): {
  formulas: ExcelFormulaEntry[];
  guides: OfficeAppGuide[];
} {
  const q = (query || '').trim().toLowerCase();
  const words = q.split(/[^a-z0-9_]+/).filter((w) => w.length >= 2);

  const scoreText = (surface: string): number => {
    if (!q) return 1;
    const hay = surface.toLowerCase();
    let score = 0;
    if (hay.includes(q)) score += 6;
    for (const w of words) {
      if (hay.includes(w)) score += 2;
    }
    return score;
  };

  const formulas =
    appFilter && appFilter !== 'excel'
      ? []
      : EXCEL_FORMULAS_CATALOG.map((f) => ({
          entry: f,
          score:
            (f.name.toLowerCase() === q ? 50 : 0) +
            scoreText(`${f.name} ${f.category} ${f.syntax} ${f.purposeEn} ${f.purposeHa} ${f.example}`),
        }))
          .filter((item) => item.score > 0)
          .sort((a, b) => b.score - a.score)
          .map((item) => item.entry);

  const guides = OFFICE_APP_GUIDES.filter((g) => !appFilter || g.appId === appFilter || (appFilter === 'access' && g.id === 'ms-outlook-access-onenote'))
    .map((g) => ({
      entry: g,
      score: scoreText(
        `${g.title} ${g.hausaTitle} ${g.summary} ${g.coreModules.map((m) => `${m.topic} ${m.details}`).join(' ')}`
      ),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.entry);

  return { formulas, guides };
}

export function buildOfficeAcademyPromptAddon(prompt: string): string {
  const q = (prompt || '').trim();
  if (!q) return '';

  const isOfficeQuery =
    /\b(microsoft\s+office|ms\s+office|ms\s*word|ms\s*excel|excel|excell|spreadsheet|workbook|worksheet|pivot\s*table|power\s*query|power\s*pivot|dax|vba|macro|formula|formulas|fomula|fomulers|formulars|xlookup|vlookup|hlookup|xmatch|index\s+match|sumif|sumifs|countif|countifs|averageif|iferror|textjoin|textsplit|datedif|networkdays|eomonth|pmt|xirr|npv|lambda|powerpoint|power\s*point|pptx|slide\s*master|morph\s+transition|presenter\s+view|microsoft\s+word|ward|mail\s+merge|section\s+break|track\s+changes|table\s+of\s+contents|outlook|ms\s+access|microsoft\s+access|onenote|publisher|onedrive|#n\/a|#value!|#ref!|#div\/0!|#spill!|#name\?)\b/i.test(
      q
    );

  if (!isOfficeQuery) return '';

  const { formulas, guides } = searchOfficeKnowledge(q);
  const topFormulas = (formulas.length > 0 ? formulas : EXCEL_FORMULAS_CATALOG.slice(0, 12)).slice(0, 12);
  const topGuides = (guides.length > 0 ? guides : OFFICE_APP_GUIDES).slice(0, 2);

  const formulaLines = topFormulas
    .map((f) => `- **${f.name}** (${f.category}): \`${f.syntax}\` — ${f.purposeEn} Example: \`${f.example}\``)
    .join('\n');

  const guideLines = topGuides
    .map(
      (g) =>
        `- **${g.title}**: ${g.coreModules
          .slice(0, 3)
          .map((m) => `${m.topic} (${m.details})`)
          .join(' | ')}`
    )
    .join('\n');

  return [
    'M2 UNIVERSAL MICROSOFT OFFICE & EXCEL ACADEMY GROUNDING:',
    'You possess complete mastery of Microsoft Office (Excel, Word, PowerPoint, Outlook, Access, OneNote, Publisher, Microsoft 365).',
    'When answering MS Office / Excel questions (in Hausa, English, Arabic, French, or any language): give exact Excel formulas inside code/inline blocks, explain every argument clearly, note dynamic array vs legacy Excel compatibility, diagnose #N/A/#VALUE!/#REF!/#DIV/0!/#SPILL! errors accurately, and give step-by-step Ribbon navigation & keyboard shortcuts.',
    formulaLines ? `Relevant Verified Excel Formulas (${EXCEL_FORMULAS_CATALOG.length} total indexed):\n${formulaLines}` : '',
    guideLines ? `Relevant Office Suite Modules:\n${guideLines}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');
}
