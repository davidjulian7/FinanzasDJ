import assert from "node:assert/strict";
import { test } from "node:test";
import { loadTs } from "./helpers/load-ts.mjs";

function crearApp() {
  let fetchImpl = async () => {
    throw new Error("fetch sin configurar");
  };
  const stores = new Map();
  const local = new Map();
  const navigator = { onLine: true };
  const app = loadTs("src/lib/api.ts", {
    mocks: {
      "./db-client": {
        getAll: async (store) => (stores.get(store) ?? []).map((row) => ({ ...row })),
        getById: async (store, id) => (stores.get(store) ?? []).find((row) => row.id === id),
        put: async (store, item) => {
          const rows = stores.get(store) ?? [];
          stores.set(store, [...rows.filter((row) => row.id !== item.id), { ...item }]);
        },
        putMany: async (store, items) => {
          stores.set(store, items.map((item) => ({ ...item })));
        },
        clearStore: async (store) => stores.set(store, []),
        remove: async (store, id) =>
          stores.set(store, (stores.get(store) ?? []).filter((row) => row.id !== id)),
      },
    },
    globals: {
      navigator,
      fetch: (...args) => fetchImpl(...args),
      localStorage: {
        getItem: (key) => local.get(key) ?? null,
        setItem: (key, value) => local.set(key, value),
      },
    },
  });
  return { ...app, stores, local, navigator, setFetch: (fn) => (fetchImpl = fn) };
}

const sinRed = async () => {
  throw new TypeError("Failed to fetch");
};

const FILAS = [
  { id: 1, descripcion: "Café", fecha: "2026-12-01", monto: 45 },
  { id: 2, descripcion: "Uber", fecha: "2026-12-02", monto: 120 },
];

const CONSUMLA = "/api/transactions?from=2026-12-01&to=2026-12-31";
const DICIEMBRE_PASADO = "/api/transactions?from=2026-11-01&to=2026-11-30";

test("un error del servidor se reporta en lugar de devolver movimientos viejos", async () => {
  let status = 200;
  const app = crearApp();
  app.setFetch(async () =>
    status === 200 ? Response.json(FILAS) : Response.json({ error: "Error interno del servidor" }, { status })
  );

  assert.deepEqual(await app.api.get(CONSUMLA), FILAS);

  status = 500;
  await assert.rejects(app.api.get(CONSUMLA), { status: 500 });
});

test("sin conexión se recuperan los movimientos guardados de la misma consulta", async () => {
  const app = crearApp();
  app.setFetch(async () => Response.json(FILAS));
  assert.deepEqual(await app.api.get(CONSUMLA), FILAS);

  app.setFetch(sinRed);
  assert.deepEqual(await app.api.get(CONSUMLA), FILAS);
});

test("los datos de otro rango no se sirven como si fueran de la consulta actual", async () => {
  const app = crearApp();
  app.setFetch(async () => Response.json(FILAS));
  await app.api.get(CONSUMLA);

  app.setFetch(sinRed);
  await assert.rejects(app.api.get(DICIEMBRE_PASADO), { status: 0 });
});

test("una respuesta vacía limpia el caché para que no sobrevivan movimientos viejos", async () => {
  let filas = FILAS;
  const app = crearApp();
  app.setFetch(async () => Response.json(filas));

  assert.equal((await app.api.get(CONSUMLA)).length, 2);
  filas = [];
  assert.deepEqual(await app.api.get(CONSUMLA), []);

  app.setFetch(sinRed);
  await assert.rejects(app.api.get(CONSUMLA), { status: 0 });
});

test("una sesión vencida no se enmascara con datos del caché", async () => {
  const app = crearApp();
  app.setFetch(async () => Response.json(FILAS));
  await app.api.get(CONSUMLA);

  app.setFetch(async () => Response.json({ error: "No autorizado" }, { status: 401 }));
  await assert.rejects(app.api.get(CONSUMLA), { status: 401, message: "No autorizado" });
});
