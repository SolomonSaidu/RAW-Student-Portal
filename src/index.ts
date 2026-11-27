import express from "express"
import type { Request, Response } from "express"
import studentRoute from "./routers/student.route"
import courseRoute from "./routers/course.route"

const app = express()
app.use(express.json())

const version: string = "v1"

app.use(`/api/${version}`, studentRoute)
app.use(`/api/${version}`, courseRoute)

app.use("", (req:Request, res:Response)=>{
    res.status(404).json({message:"Page not found"})
})

app.get(`/api/${version}/health`, (_req: Request, res: Response)=>{
    res.status(200).json({
        status:"Ok"
    })
})





export default app