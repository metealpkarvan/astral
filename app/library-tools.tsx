'use client';
import {useId} from 'react';

export function LibrarySearch({label,placeholder,value,onChange}:{label:string;placeholder:string;value:string;onChange:(value:string)=>void}){
 const id=useId();
 return <div className="field library-search"><label htmlFor={id}>{label}</label><input id={id} type="search" value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} autoComplete="off" maxLength={120}/></div>;
}
