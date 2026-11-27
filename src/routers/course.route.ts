import express from "express"
import type { Request, Response } from "express";

const routes = express.Router()


routes.get("/course", (req:Request, res:Response)=>{
    res.status(200).json({courses:[]})
})

export default routes;