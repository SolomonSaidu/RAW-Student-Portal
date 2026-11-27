import express from "express"
import studentController from "../controllers/student.controller"
import validateStudent from "../middleware/validate.middleware"
import type { Request, Response } from "express"

const routes = express.Router()


routes.get("/student", (req:Request, res:Response)=>{
    res.status(200).json({students:[]})
})
routes.post(`/student/register`, studentController.RegisterStudents)
routes.post(`/student`, validateStudent, studentController.getStudents)

export default routes