import express from "express"
import studentController from "../controllers/student.controller"
import validateStudent from "../middleware/validate.middleware"
import type { Request, Response } from "express"
import authenticate from "../middleware/auth.middleware"

const routes = express.Router()


// routes.get("/student", (req:Request, res:Response)=>{
//     res.status(200).json({students:[]})
// })
routes.post(`/student/register`, studentController.RegisterStudents)
routes.post(`/student/login`, studentController.logInStudents)
routes.get(`/student`, authenticate, studentController.getStudents)

export default routes