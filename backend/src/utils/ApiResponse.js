export class ApiResponse{
    constructor(statusCode,message,data = null,meta = null){
        this.success = statusCode >= 200 && statusCode < 400;
        this.message = message;
        this.data = data;
        if(meta){
            this.meta = meta
        }
    }

    static success(message, data = null, statusCode = 200, meta = null){
        return new ApiResponse(statusCode, message, data, meta);
    }

    static error(message, statusCode = 500, data = null){
        return new ApiResponse(statusCode,message,data)
    }
}