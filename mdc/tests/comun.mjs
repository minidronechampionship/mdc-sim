// comun.mjs: lo que comparten los tests de la edición MDC (funcional.mjs y compat.mjs).
//
// This file is part of the MDC edition of WebFPV (GPLv3 or later).
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/*
 * Un fallo es ROTURA (algo nuestro ha dejado de funcionar) o REVISAR (algo ha
 * cambiado y lo tiene que decidir o hacer una persona: una fila de menú nueva,
 * una frase sin traducir, otra luz).
 */
export function libreta() {
  const notas = [];
  const comprobar = (nombre, ok, detalle, tipo = 'ROTURA') => {
    notas.push({ nombre, ok: Boolean(ok), tipo, detalle });
    if (!ok) {
      const d = detalle === undefined ? '' : `\n         ${typeof detalle === 'string' ? detalle : JSON.stringify(detalle)}`;
      console.log(`  ${tipo.padEnd(7)}  ${nombre}${d.slice(0, 1500)}`);
    } else if (process.argv.includes('--todo')) {
      console.log(`  bien     ${nombre}`);
    }
    return Boolean(ok);
  };
  const revisar = (nombre, ok, detalle) => comprobar(nombre, ok, detalle, 'REVISAR');
  return { notas, comprobar, revisar };
}

/* Un programa hasta el final: { codigo, salida }. */
export function correr(orden, args, { cwd = RAIZ, limite = 120000, eco = false } = {}) {
  return new Promise((listo) => {
    const p = spawn(orden, args, { cwd });
    let salida = '';
    const oir = (d) => {
      salida += d;
      if (eco) {
        process.stdout.write(d);
      }
    };
    p.stdout.on('data', oir);
    p.stderr.on('data', oir);
    const reloj = setTimeout(() => {
      salida += `\nSin terminar en ${limite / 1000} s`;
      p.kill();
    }, limite);
    p.on('error', (e) => {
      clearTimeout(reloj);
      listo({ codigo: -1, salida: `${salida}\n${e.message}` });
    });
    p.on('close', (codigo) => {
      clearTimeout(reloj);
      listo({ codigo: codigo ?? -1, salida });
    });
  });
}
