
import { Link } from "react-router-dom";
import { ArrowLeft, Search } from "lucide-react";

const NotFound = () => {
    return (
        <div className="min-h-[75vh] bg-[#f8f6f2] flex items-center justify-center px-5">
            <div className="text-center max-w-lg">
                <p className="font-display text-8xl md:text-9xl text-[#bd9567]">
                    404
                </p>

                <h1 className="font-display text-3xl md:text-4xl mt-4">
                    Page Not Found
                </h1>

                <p className="text-gray-500 mt-4 leading-7">
                    Sorry, the page you're looking for doesn't exist or may have
                    been moved.
                </p>

                <div className="flex flex-wrap justify-center gap-3 mt-8">
                    <Link
                        to="/"
                        className="inline-flex items-center gap-2 bg-[#171717] text-white px-6 py-3.5 rounded-full hover:bg-[#bd9567] transition"
                    >
                        <ArrowLeft size={17} /> Back Home
                    </Link>

                    <Link
                        to="/shop"
                        className="inline-flex items-center gap-2 border border-gray-300 px-6 py-3.5 rounded-full hover:bg-white transition"
                    >
                        <Search size={17} /> Browse Products
                    </Link>
                </div>

                <p className="text-xs tracking-widest uppercase text-gray-400 mt-12">
                    SHOPORA
                </p>
            </div>
        </div>
    );
};

export default NotFound;
