import { Link } from "react-router-dom"

const NavBar = ()=> {

    const navlinks = [
        
        {
             href:'/',
             name: 'Home'
        },
         {
             href:'Contact',
             name: 'Contact'
        },
         {
             href:'about',
             name: 'About'
        },
        // {

        //     href:'still working on',
        //     name:'we are working on it'
        // },
    ]
return(
 <div>
    {
                        
 
                        navlinks.map((link)=>
                        
                        <a href={link.href} >
                            <button> </button>
                        </a>
                        )



    }

 </div>

  
    
)
   
}
export default NavBar