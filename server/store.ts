import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import pg from 'pg';
export async function openStore(){
 const connectionString=process.env.DATABASE_URL;
 if(connectionString){const pool=new pg.Pool({connectionString,max:3,connectionTimeoutMillis:15000});await pool.query('CREATE TABLE IF NOT EXISTS avalong_rooms (code text PRIMARY KEY, snapshot jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())');return {kind:'postgres',async load(){const r=await pool.query('SELECT snapshot FROM avalong_rooms');return r.rows.map(x=>x.snapshot);},async save(room:any){await pool.query('INSERT INTO avalong_rooms(code,snapshot) VALUES($1,$2) ON CONFLICT(code) DO UPDATE SET snapshot=$2,updated_at=now()',[room.code,JSON.stringify(room)]);},async remove(code:string){await pool.query('DELETE FROM avalong_rooms WHERE code=$1',[code]);},async health(){await pool.query('SELECT 1');},async close(){await pool.end();}};}
 if(process.env.NODE_ENV==='production')throw new Error('Production requires an independent DATABASE_URL');
 const path=process.env.LOCAL_DB_PATH||'data/avalong.sqlite';mkdirSync(dirname(path),{recursive:true});const db=new DatabaseSync(path);db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY,snapshot TEXT NOT NULL)');return {kind:'sqlite',async load(){return db.prepare('SELECT snapshot FROM rooms').all().map(x=>JSON.parse(x.snapshot as string));},async save(room:any){db.prepare('INSERT INTO rooms VALUES(?,?) ON CONFLICT(code) DO UPDATE SET snapshot=excluded.snapshot').run(room.code,JSON.stringify(room));},async remove(code:string){db.prepare('DELETE FROM rooms WHERE code=?').run(code);},async health(){db.prepare('SELECT 1').get();},async close(){db.close();}};
}
