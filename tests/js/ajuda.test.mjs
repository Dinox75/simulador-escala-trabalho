import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanDiagnostic,makeText,maskedName,mailDraft} from '../../docs/demo/ajuda-core.mjs';
test('nome opcional fica vazio ou mantém só primeiro e último',()=>{
 assert.equal(maskedName('   '),'');assert.equal(maskedName('Ana Maria de Souza'),'Ana ••• Souza');
});
test('diagnóstico exclui identidade, matrícula, nome da escala e observação',()=>{
 assert.deepEqual(cleanDiagnostic({consulta:'2026-12-15',resultadoBase:'Trabalhando',nome:'Ana',matricula:'123',note:'não incluir',nomeEscala:'privado'}),{consulta:'2026-12-15',resultadoBase:'Trabalhando'});
});
test('relatório distingue resultado calculado de status ajustado',()=>{
 const s=makeText({protocol:'ESC-EXEMPLO',reason:'Erro no app',description:'',name:'',diagnostic:{resultadoBase:'Trabalhando',ajuste:'Sim',resultadoAjustado:'Folga'}});
 assert.match(s,/Resultado calculado: Trabalhando/);assert.match(s,/Status ajustado: Folga/);assert.doesNotMatch(s,/Nome informado/);
});
test('rascunho mantém caracteres no corpo sem alterar destinatário',()=>{
 const uri=mailDraft('contato@example.invalid','Suporte','Ciclo A & B\nFim');
 assert.match(uri,/^mailto:contato@example\.invalid\?/);
 assert.equal(new URL(uri).searchParams.get('body'),'Ciclo A & B\r\nFim');
 assert.equal(mailDraft('contato@example.invalid?cc=outro@example.invalid','Teste',''),null);
});
