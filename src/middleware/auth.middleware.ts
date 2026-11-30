import type { Request, Response , NextFunction} from "express";
import jwt  from "jsonwebtoken";

const authenticate = (req:Request, res:Response, next:NextFunction) =>{
    try {
        const authHeader = req.headers.authorization;

        if(!authHeader || !authHeader.startsWith("Bearer ")){
            return res.status(400).json({
                message:"Access denied. No token provided."
            })
        }

        const token = authHeader.split(" ")[1];

        const decode = jwt.verify(token, process.env.JWT_SECRET!)

        req.user = decode
        next()
    } catch (error) {
        
    }
}

export default authenticate;