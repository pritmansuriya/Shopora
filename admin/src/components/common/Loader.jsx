import {LoaderCircle} from "lucide-react"

const Loader = ({ text = "Loading..."}) => {
    return (
        <div className="loader-screen">
            <LoaderCircle size={35} className="loader-icon" />
            <p>{text}</p>
        </div>
    );
};

export default Loader;