const quotedExample = String.raw`printf( "aaa  /*  comment  */ \n" );`;
const escapedCharacter = String.raw`if ( c == '\'' ) {`;
const plainCharacter = "if ( c == 'z' ) {";
export const scans = [
  {name:'crt_fgets.txt',size:100,fragments:['/*   "aaaaaaa"  */',"/* aaa  'a'  */",escapedCharacter,String.raw`printf( "  \'  " );`,quotedExample],bad:2},
  {name:'notes.txt',size:80,fragments:['/* "title" */',"/* 'n' */",plainCharacter,String.raw`printf( "prefix \" /*keep*/ end" );`,quotedExample],bad:3},
  {name:'input.txt',size:120,fragments:['/* "word" **/',"/* 'p' */",plainCharacter,String.raw`printf( " \' " );`,quotedExample],bad:0},
  {name:'report.txt',size:90,fragments:['/* "abc" */',"/* 'a' **/",plainCharacter,String.raw`printf( " \' " );`,quotedExample],bad:1},
];
export const conditionBank=['!quote1','!quote2','(!quote1 || !quote2)','(!quote1 && !quote2)','(quote1 || quote2)','(quote1 && quote2)'];
export const assignmentBank=['c_mode = !c_mode','c_mode = quote1 && quote2','quote1 = !quote1','quote1 = !quote2','quote1 = quote2',
  'quote2 = !quote1','quote2 = !quote2','quote2 = quote1'];

export const firstProgram=String.raw`#include <stdio.h>
void quote(char);

int main(void)
{
    int c1, c2;

    while ((c1 = getchar()) != EOF) {
        /* 一重引用符、二重引用符、斜線を検出 */
        if (c1 == '\'') quote('\'');
        else if (c1 == '\"') quote('\"');
        else if (c1 == '/') {
            c2 = getchar();
            if (c2 == '*') {
                /* 注釈文字列の除去 */
                while (1) {
                    while ((c1 = getchar()) != '*') ;
                    c2 = getchar();
                    if (c2 == '/') break;
                }
            }
            else {
                putchar(c1);
                putchar(c2);
            }
        }
        else putchar(c1);
    }
}

void quote(char c)
{
    char cc;

    putchar(c);
    while ((cc = getchar()) != c) putchar(cc);
    putchar(cc);
}`;

export const secondProgram=String.raw`#include <stdio.h>

int main(void)
{
    int c1, c2;
    int c_mode = 0;  /* 注釈モードをオフに初期化 */
    int quote1 = 0;  /* 文字定数モードをオフに初期化 */
    int quote2 = 0;  /* 文字列リテラルモードをオフに初期化 */

    for (c1 = getchar(); (c2 = getchar()) != EOF; c1 = c2) {
        if (!c_mode) {
            /* 文字定数又は文字列リテラルの中で逆斜線を検出 */
            if (［a］ && c1 == '\\') {
                putchar(c1);
                putchar(c2);
                c2 = getchar();
                continue;
            }
            else if (!quote2 && c1 == '\'')
                ［b］;
            else if (!quote1 && c1 == '\"')
                ［c］;
            else if (［d］ && c1 == '/' && c2 == '*') {
                ［e］;
                c2 = getchar();
                continue;
            }
            putchar(c1);
        }
        else {
            if (c1 == '*' && c2 == '/') {
                ［e］;
                c2 = getchar();
            }
        }
    }
    putchar(c1);
}`;

export function exampleProgram(name:string,size:number,comments:boolean){
  const start=comments?'/* This program uses fgets to display\n * a line from a file on the screen. */\n':'\n';
  const mark=(text:string)=>comments?'  /* '+text+' */':'  ';
  return start+'#include <stdio.h>\nint main( void )\n{\n'+
    '    FILE *stream;'+mark('file pointer')+'\n    char line['+size+'];'+mark('input stream')+'\n\n'+
    '    if( (stream = fopen( "'+name+'", "r" )) != NULL )\n    {\n'+
    '        if( fgets( line, '+size+', stream ) == NULL )\n'+
    '            printf( "fgets error\\n" );'+mark('error message')+'\n'+
    '        else\n            printf( "%s", line );\n        fclose( stream );\n    }\n}';
}
